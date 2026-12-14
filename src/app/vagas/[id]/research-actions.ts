"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { countAiRequestsLastDay, logAiRequest, type AiRequestKind } from "@/lib/ai/usage";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { jobMatches, jobResearch, jobs } from "@/lib/db/schema";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { visibleJobsCondition } from "@/lib/jobs/visibility";
import { getMyProfile } from "@/lib/profile/queries";
import { MIN_DESCRIPTION_CHARS } from "@/lib/research/auto-rules";
import {
  getMaxAutoResearchPerDay,
  getMaxPastedResearchPerDay,
  getMaxWebResearchPerDay,
} from "@/lib/research/limits";
import type { CompanyData } from "@/lib/research/prompts";
import { RESEARCH_MODEL, buildResearch, searchCompany } from "@/lib/research/research";
import { pastedTextSchema, type ResearchResult, type ResearchSource } from "@/lib/research/schema";

// Pesquisa da vaga (§12.3 e §12.6). Três actions, um fluxo só (runResearch).

export type ResearchView = {
  mode: ResearchMode;
  result: ResearchResult;
  sources: ResearchSource[];
  updatedAt: string; // ISO: datas não atravessam a fronteira servidor → cliente como Date
};

export type ResearchActionResult = { ok: true; research: ResearchView } | { ok: false; error: string };

const jobIdSchema = z.uuid();
const NOT_FOUND = "Vaga não encontrada.";

type ResearchMode = "web" | "colado" | "vaga";
type ResearchInput = { mode: "web" } | { mode: "colado"; text: string } | { mode: "vaga" };

const LIMITS: Record<ResearchMode, { kind: AiRequestKind; max: () => number; label: string }> = {
  web: { kind: "pesquisa_web", max: getMaxWebResearchPerDay, label: "pesquisas na web" },
  colado: { kind: "pesquisa_colada", max: getMaxPastedResearchPerDay, label: "pesquisas com texto colado" },
  // O mesmo limite da pesquisa automática (RN-A6).
  vaga: { kind: "pesquisa_auto", max: getMaxAutoResearchPerDay, label: "pesquisas a partir da vaga" },
};

// Botão "Pesquisar na web" (depois da confirmação de custo, RN-P8).
export async function researchWithWeb(jobId: string): Promise<ResearchActionResult> {
  return runResearch(jobId, { mode: "web" });
}

// Botão "Analisar" do texto colado (RN-P2).
export async function researchWithPastedText(
  jobId: string,
  pastedText: string,
): Promise<ResearchActionResult> {
  const text = pastedTextSchema.safeParse(pastedText);
  if (!text.success) return { ok: false, error: text.error.issues[0].message };
  return runResearch(jobId, { mode: "colado", text: text.data });
}

// Botão "Gerar a partir da vaga" (§12.6, RN-A8): sem busca e sem custo extra.
// Faz upsert, como os outros botões (RN-A3).
export async function researchFromJob(jobId: string): Promise<ResearchActionResult> {
  return runResearch(jobId, { mode: "vaga" });
}

// CORE. A ordem importa:
// 1) usuário da sessão + entrada validada; 2) limite diário ANTES de gastar com IA;
// 3) vaga visível para este usuário (senão "não encontrada", RN-P5);
// 4) registra a chamada; 5) IA; 6) só salva se tudo deu certo (RN-P3, RN-P9);
// 7) upsert: no máximo uma pesquisa por usuário e vaga (RN-P6).
async function runResearch(
  jobId: string,
  input: ResearchInput,
): Promise<ResearchActionResult> {
  const user = await requireUser();
  const id = jobIdSchema.safeParse(jobId);
  if (!id.success) return { ok: false, error: NOT_FOUND };

  const profile = await getMyProfile();
  if (!profile) return { ok: false, error: "Complete seu perfil primeiro." };
  if (profile.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };

  const limit = LIMITS[input.mode];
  const max = limit.max();
  if ((await countAiRequestsLastDay(user.id, limit.kind)) >= max) {
    return { ok: false, error: `Limite de ${max} ${limit.label} por dia atingido.` };
  }

  // visibleJobsCondition: vaga `manual` de outro usuário não existe para mim.
  const [job] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.id, id.data), visibleJobsCondition(user.id)));
  if (!job) return { ok: false, error: NOT_FOUND };
  // RN-A5: descrição curta demais não tem o que resumir. Checado antes de gastar.
  if (input.mode === "vaga" && job.description.trim().length < MIN_DESCRIPTION_CHARS) {
    return { ok: false, error: "A descrição da vaga é curta demais. Pesquise na web ou cole dados da empresa." };
  }

  const [match] = await db
    .select({ missingSkills: jobMatches.missingSkills })
    .from(jobMatches)
    .where(and(eq(jobMatches.jobId, job.id), eq(jobMatches.userId, user.id)));

  // Registrado antes da IA: mesmo se der erro, a chamada custou.
  await logAiRequest(user.id, limit.kind);

  let company: CompanyData;
  let sources: ResearchSource[] = [];
  let result: ResearchResult | null;
  try {
    if (input.mode === "web") {
      const search = await searchCompany(job);
      if (!search) {
        return {
          ok: false,
          error: "Não achei informações sobre a empresa na web. Tente colar os dados da empresa.",
        };
      }
      company = { mode: "web", notes: search.notes };
      sources = search.sources;
    } else if (input.mode === "colado") {
      company = { mode: "colado", text: input.text };
    } else {
      company = { mode: "vaga" };
    }
    result = await buildResearch(profile, job, match ?? null, company);
  } catch (error) {
    console.error("[pesquisa] erro ao pesquisar:", error);
    return { ok: false, error: "Não consegui fazer a pesquisa agora. Tente de novo." };
  }
  if (!result) return { ok: false, error: "A IA devolveu uma resposta inválida. Tente de novo." };

  // Upsert: se já existe pesquisa deste usuário para esta vaga, substitui (RN-P6).
  // O UNIQUE(user_id, job_id) garante isso mesmo com dois cliques ao mesmo tempo.
  const [saved] = await db
    .insert(jobResearch)
    .values({ userId: user.id, jobId: job.id, mode: input.mode, result, sources, model: RESEARCH_MODEL })
    .onConflictDoUpdate({
      target: [jobResearch.userId, jobResearch.jobId],
      set: { mode: input.mode, result, sources, model: RESEARCH_MODEL, updatedAt: new Date() },
    })
    .returning();

  revalidatePath(`/vagas/${job.id}`);
  return {
    ok: true,
    research: {
      mode: saved.mode,
      result: saved.result,
      sources: saved.sources,
      updatedAt: saved.updatedAt.toISOString(),
    },
  };
}
