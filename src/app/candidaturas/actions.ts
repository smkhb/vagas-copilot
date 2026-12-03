"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { countAiRequestsLastDay, logAiRequest } from "@/lib/ai/usage";
import { generateCoverLetter, type CoverLetter } from "@/lib/applications/cover-letter";
import { nextAppliedAt, statusSchema } from "@/lib/applications/status";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { applications, jobMatches, jobs } from "@/lib/db/schema";
import { getMyProfile } from "@/lib/profile/queries";

// Todas as actions: 1) pegam o usuário da sessão, 2) validam a entrada com Zod,
// 3) filtram por user_id em toda escrita. Nunca confiamos em ids vindos do navegador.

export type ActionResult = { ok: true } | { ok: false; error: string };

const jobIdSchema = z.uuid();
const MAX_LETTERS_PER_DAY = 20;

// Garante que existe uma candidatura (status "salva") para a vaga e devolve o id.
// Se já existir, não mexe em nada.
async function ensureApplication(userId: string, jobId: string): Promise<string> {
  await db.insert(applications).values({ userId, jobId }).onConflictDoNothing();
  const [row] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.jobId, jobId)));
  return row.id;
}

async function jobExists(jobId: string): Promise<boolean> {
  const [row] = await db.select({ id: jobs.id }).from(jobs).where(eq(jobs.id, jobId));
  return Boolean(row);
}

function refresh(jobId?: string) {
  revalidatePath("/candidaturas");
  revalidatePath("/vagas");
  if (jobId) revalidatePath(`/vagas/${jobId}`);
}

// Botão "Salvar" (em /vagas e /vagas/[id]).
export async function saveJob(jobId: string): Promise<ActionResult> {
  const user = await requireUser();
  const id = jobIdSchema.safeParse(jobId);
  if (!id.success || !(await jobExists(id.data))) {
    return { ok: false, error: "Vaga não encontrada." };
  }
  await ensureApplication(user.id, id.data);
  refresh(id.data);
  return { ok: true };
}

// Muda o status (arrastar no kanban, select do card, "Marquei como aplicada").
// Se a vaga ainda não estava salva, cria a candidatura antes.
export async function updateStatus(jobId: string, status: string): Promise<ActionResult> {
  const user = await requireUser();
  const input = z.object({ jobId: jobIdSchema, status: statusSchema }).safeParse({
    jobId,
    status,
  });
  if (!input.success || !(await jobExists(input.data.jobId))) {
    return { ok: false, error: "Dados inválidos." };
  }

  const applicationId = await ensureApplication(user.id, input.data.jobId);
  const [current] = await db
    .select({ appliedAt: applications.appliedAt })
    .from(applications)
    .where(eq(applications.id, applicationId));

  await db
    .update(applications)
    .set({
      status: input.data.status,
      appliedAt: nextAppliedAt(current.appliedAt, input.data.status),
    })
    .where(and(eq(applications.id, applicationId), eq(applications.userId, user.id)));

  refresh(input.data.jobId);
  return { ok: true };
}

const textFieldsSchema = z.object({
  jobId: jobIdSchema,
  coverLetter: z.string().max(5000, "Carta muito longa").optional(),
  notes: z.string().max(5000, "Notas muito longas").optional(),
});

// Salva a carta editada à mão e/ou as notas pessoais.
export async function saveTexts(input: {
  jobId: string;
  coverLetter?: string;
  notes?: string;
}): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = textFieldsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }
  if (!(await jobExists(parsed.data.jobId))) return { ok: false, error: "Vaga não encontrada." };
  // No demo, as cartas prontas não podem ser sobrescritas (o reset diário não as recria).
  if (parsed.data.coverLetter !== undefined && (await getMyProfile())?.isDemo) {
    return { ok: false, error: DEMO_BLOCKED_ERROR };
  }

  const applicationId = await ensureApplication(user.id, parsed.data.jobId);
  await db
    .update(applications)
    .set({ coverLetter: parsed.data.coverLetter, notes: parsed.data.notes })
    .where(and(eq(applications.id, applicationId), eq(applications.userId, user.id)));

  refresh(parsed.data.jobId);
  return { ok: true };
}

export type GenerateLetterResult =
  | { ok: true; letter: CoverLetter }
  | { ok: false; error: string };

// Botão "Gerar carta": chama a IA, salva resumo + carta na candidatura.
export async function generateLetter(jobId: string): Promise<GenerateLetterResult> {
  const user = await requireUser();
  const id = jobIdSchema.safeParse(jobId);
  if (!id.success) return { ok: false, error: "Vaga não encontrada." };

  const profile = await getMyProfile();
  if (!profile) return { ok: false, error: "Complete seu perfil primeiro." };
  if (profile.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };

  // Limite diário: conta as cartas geradas nas últimas 24 h (log em ai_requests).
  if ((await countAiRequestsLastDay(user.id, "carta")) >= MAX_LETTERS_PER_DAY) {
    return { ok: false, error: `Limite de ${MAX_LETTERS_PER_DAY} cartas por dia atingido.` };
  }

  const [job] = await db.select().from(jobs).where(eq(jobs.id, id.data));
  if (!job) return { ok: false, error: "Vaga não encontrada." };
  const [match] = await db
    .select({ reasons: jobMatches.reasons, missingSkills: jobMatches.missingSkills })
    .from(jobMatches)
    .where(and(eq(jobMatches.jobId, job.id), eq(jobMatches.userId, user.id)));

  await logAiRequest(user.id, "carta");

  let letter: CoverLetter | null;
  try {
    letter = await generateCoverLetter(profile, job, match ?? null);
  } catch (error) {
    console.error("[carta] erro ao gerar:", error);
    return { ok: false, error: "Não consegui gerar a carta agora. Tente de novo." };
  }
  if (!letter) return { ok: false, error: "A IA devolveu uma resposta inválida. Tente de novo." };

  const applicationId = await ensureApplication(user.id, job.id);
  await db
    .update(applications)
    .set({
      fitSummary: letter.resumo,
      coverLetter: letter.carta,
      coverLetterGeneratedAt: new Date(),
    })
    .where(and(eq(applications.id, applicationId), eq(applications.userId, user.id)));

  refresh(job.id);
  return { ok: true, letter };
}
