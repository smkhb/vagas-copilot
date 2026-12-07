"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { countAiRequestsLastDay, logAiRequest } from "@/lib/ai/usage";
import { ensureApplication, jobExists } from "@/lib/applications/save";
import { requireUser } from "@/lib/auth";
import {
  MAX_PROJECT_NOTE_CHARS,
  MAX_TAILORED_CV_CHARS,
  getMaxTailoredCvPerDay,
} from "@/lib/cv/limits";
import { findInventedSkills, generateTailoredCv } from "@/lib/cv/tailor";
import { db } from "@/lib/db";
import { applications, jobs } from "@/lib/db/schema";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { fetchReadme, parseRepoUrl } from "@/lib/github/readme";
import { visibleJobsCondition } from "@/lib/jobs/visibility";
import { getMyProfile } from "@/lib/profile/queries";
import { getMyJobResearch } from "@/lib/research/queries";

// CV para a vaga (§12.4).

const NOT_FOUND = "Vaga não encontrada.";

// Campo vazio vira null: "sem link" / "sem nota".
const emptyToNull = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? null : value;

// RN-C1: link opcional, só https. Se for do GitHub, precisa ser github.com/{dono}/{repo}.
const projectUrlSchema = z.preprocess(
  emptyToNull,
  z
    .url({ protocol: /^https$/, error: "Use um link https://." })
    .max(500, "Link muito longo.")
    .refine((url) => new URL(url).hostname !== "github.com" || parseRepoUrl(url) !== null, {
      error: "Use o link do repositório: https://github.com/dono/repo.",
    })
    .nullable(),
);

const generateInputSchema = z.object({
  jobId: z.uuid(),
  projectUrl: projectUrlSchema,
  projectNote: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(MAX_PROJECT_NOTE_CHARS, `A nota tem no máximo ${MAX_PROJECT_NOTE_CHARS} caracteres.`)
      .nullable(),
  ),
});

export type GenerateTailoredCvResult =
  | { ok: true; cv: string; inventedSkills: string[] }
  | { ok: false; error: string };

// CORE. A ordem importa:
// 1) usuário da sessão + entrada validada; 2) perfil com CV (RN-C1) e fora do demo;
// 3) limite diário ANTES de gastar com IA (RN-C8); 4) vaga visível para mim (RN-C7);
// 5) README (grátis) antes de registrar a chamada: link quebrado não gasta o limite;
// 6) registra a chamada; 7) IA; 8) só salva se tudo deu certo (RN-C6).
export async function generateTailoredCvAction(input: {
  jobId: string;
  projectUrl: string;
  projectNote: string;
}): Promise<GenerateTailoredCvResult> {
  const user = await requireUser();
  const parsed = generateInputSchema.safeParse(input);
  if (!parsed.success) {
    // Id inválido conta como "não encontrada"; nos outros campos, mostra o motivo.
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.path[0] === "jobId" ? NOT_FOUND : issue.message };
  }
  const { jobId, projectUrl, projectNote } = parsed.data;

  const profile = await getMyProfile();
  if (!profile) return { ok: false, error: "Complete seu perfil primeiro." };
  if (profile.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };
  if (!profile.cvText?.trim()) return { ok: false, error: "Envie seu CV primeiro (em Perfil)." };

  const max = getMaxTailoredCvPerDay();
  if ((await countAiRequestsLastDay(user.id, "cv_vaga")) >= max) {
    return { ok: false, error: `Limite de ${max} CVs por dia atingido.` };
  }

  // visibleJobsCondition: vaga `manual` de outro usuário não existe para mim.
  const [job] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.id, jobId), visibleJobsCondition(user.id)));
  if (!job) return { ok: false, error: NOT_FOUND };

  // Só links do GitHub são lidos; qualquer outro link vale só como texto (§12.4).
  let readme: string | null = null;
  const repo = projectUrl ? parseRepoUrl(projectUrl) : null;
  if (repo) {
    const result = await fetchReadme(repo);
    if (!result.ok) return { ok: false, error: result.error };
    readme = result.text;
  }

  // RN-C5: a pesquisa é minha (filtro por user_id) e é opcional.
  const research = await getMyJobResearch(user.id, job.id);

  await logAiRequest(user.id, "cv_vaga");

  let cv: string;
  try {
    const result = await generateTailoredCv(
      profile,
      job,
      { url: projectUrl, note: projectNote, readme },
      research ? { empresa: research.result.empresa, vaga: research.result.vaga } : null,
    );
    if (!result) return { ok: false, error: "A IA devolveu uma resposta inválida. Tente de novo." };
    cv = result.cv;
  } catch (error) {
    console.error("[cv-vaga] erro ao gerar:", error);
    return { ok: false, error: "Não consegui gerar o CV agora. Tente de novo." };
  }

  // RN-C4: fontes = tudo o que o candidato forneceu (a vaga e a pesquisa NÃO contam).
  const sources = [profile.cvText, profile.skills.join(", "), readme ?? "", projectNote ?? ""];
  const inventedSkills = findInventedSkills(cv, sources);

  // RN-C6: cria a candidatura como "Salva" se não existir (igual à carta) e grava o CV.
  const applicationId = await ensureApplication(user.id, job.id);
  await db
    .update(applications)
    .set({ tailoredCv: cv, tailoredCvGeneratedAt: new Date(), projectUrl })
    .where(and(eq(applications.id, applicationId), eq(applications.userId, user.id)));

  revalidatePath(`/vagas/${job.id}`);
  revalidatePath("/candidaturas");
  return { ok: true, cv, inventedSkills };
}

const saveInputSchema = z.object({
  jobId: z.uuid(),
  cv: z.string().max(MAX_TAILORED_CV_CHARS, "CV muito longo."),
});

export type SaveTailoredCvResult = { ok: true } | { ok: false; error: string };

// Botão "Salvar edição" do CV gerado (RN-C6). Mesmas checagens de dono das outras actions.
export async function saveTailoredCvAction(input: {
  jobId: string;
  cv: string;
}): Promise<SaveTailoredCvResult> {
  const user = await requireUser();
  const parsed = saveInputSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: issue.path[0] === "jobId" ? NOT_FOUND : issue.message };
  }
  if (!(await jobExists(user.id, parsed.data.jobId))) return { ok: false, error: NOT_FOUND };
  if ((await getMyProfile())?.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };

  const applicationId = await ensureApplication(user.id, parsed.data.jobId);
  await db
    .update(applications)
    .set({ tailoredCv: parsed.data.cv })
    .where(and(eq(applications.id, applicationId), eq(applications.userId, user.id)));

  revalidatePath(`/vagas/${parsed.data.jobId}`);
  return { ok: true };
}
