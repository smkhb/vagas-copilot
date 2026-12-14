"use server";

import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { isOutsideBrazil } from "@/config/companies";
import { countAiRequestsLastDay, logAiRequest, type AiRequestKind } from "@/lib/ai/usage";
import { ensureApplication } from "@/lib/applications/save";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { applications, jobMatches, jobs, type Job, type Profile } from "@/lib/db/schema";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { toJobRow } from "@/lib/ingest";
import {
  extractedJobSchema,
  extractJobFields as extractWithAi,
  pastedTextSchema,
  type ExtractedJob,
} from "@/lib/jobs/extract";
import { getMaxManualAddsPerDay, isOverDailyLimit } from "@/lib/jobs/limits";
import { parseJobUrl } from "@/lib/jobs/parse-url";
import { scoreAndSaveMatch } from "@/lib/matching/run";
import { getMyProfile } from "@/lib/profile/queries";
import { autoResearchIfMissing } from "@/lib/research/auto";
import { fetchGreenhouseJob } from "@/lib/sources/greenhouse";
import type { NormalizedJob } from "@/lib/sources/types";

// "Adicionar vaga" em /vagas (SPEC §12.2). Três actions, uma por passo do modal:
//   1. addJobFromUrl: colo o link. Greenhouse é buscado pela API; Gupy só se já
//      estiver no banco; o resto pede o texto (nunca abrimos o link: RN-M2).
//   2. extractJobFields: colo o texto, a IA tira título/empresa/local.
//   3. saveManualJob: confiro os campos e salvo.
// Mesmo padrão das outras actions: usuário da sessão → bloqueio do demo → Zod →
// tudo filtrado pelo usuário. Nada é salvo antes de todas as checagens (RN-M10).

// Só http(s): o link vira um <a href> na tela, e "javascript:..." seria um XSS.
const jobUrlSchema = z.url({ protocol: /^https?$/, error: "Link inválido." });

export type AddJobResult =
  | { ok: true; kind: "saved"; jobId: string; existing: boolean; scored: boolean }
  | { ok: true; kind: "needs_text"; reason: string }
  | { ok: false; error: string };

export type ExtractResult = { ok: true; fields: ExtractedJob } | { ok: false; error: string };

const NOT_FOUND_ERROR = "Vaga encerrada ou não encontrada.";
const NEEDS_TEXT_REASON = "Não buscamos vagas desse site. Cole o texto da vaga.";
const GUPY_NEEDS_TEXT_REASON =
  "O Gupy não deixa buscar uma vaga pelo link e ela ainda não está no app. Cole o texto da vaga.";

type Ready = { ok: true; profile: Profile } | { ok: false; error: string };

// Perfil completo e fora do modo demo (a adição gasta IA).
async function requireEditableProfile(): Promise<Ready> {
  const profile = await getMyProfile();
  if (!profile) return { ok: false, error: "Complete seu perfil primeiro." };
  if (profile.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };
  return { ok: true, profile };
}

// CORE (RN-M11): conta o que o usuário já fez nas últimas 24 h, antes de gastar IA.
async function limitError(userId: string, kind: AiRequestKind): Promise<string | null> {
  const max = getMaxManualAddsPerDay();
  if (isOverDailyLimit(await countAiRequestsLastDay(userId, kind), max)) {
    return `Limite de ${max} vagas adicionadas por dia atingido. Tente amanhã.`;
  }
  return null;
}

// CORE (RN-M4, RN-M7): grava a vaga nova e a candidatura "Salva" numa transação só.
// Se algo falhar no meio, o banco desfaz tudo: nunca fica vaga sem candidatura.
async function insertJobWithApplication(userId: string, job: NormalizedJob): Promise<Job> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(jobs)
      .values({ ...toJobRow(job), addedBy: userId }) // skills, área e hash como na ingestão
      .returning();
    await tx.insert(applications).values({ userId, jobId: row.id }).onConflictDoNothing();
    return row;
  });
}

// Dá a nota logo depois de adicionar (RN-M4), sem pré-filtro: o usuário escolheu a vaga.
// Se a IA falhar, a vaga continua salva; a tela avisa e o cron tenta de novo amanhã.
async function scoreRightAway(profile: Profile, job: Job): Promise<boolean> {
  try {
    return await scoreAndSaveMatch(profile, job);
  } catch (error) {
    console.error(`[add-job] falha ao dar nota para "${job.title}":`, error);
    return false;
  }
}

// §12.6: a vaga entrou no meu fluxo. A pesquisa a partir da descrição roda
// depois da resposta (after), para não atrasar a adição (RN-A4).
function researchLater(profile: Profile, jobId: string) {
  after(() => autoResearchIfMissing(profile, jobId));
}

function refresh(jobId: string) {
  revalidatePath("/vagas");
  revalidatePath("/candidaturas");
  revalidatePath(`/vagas/${jobId}`);
}

// CORE (RN-M3): a vaga já existe (veio da busca ou alguém já colou o link).
// Não cria outra: garante a candidatura, dá a nota se faltar e devolve a existente.
async function openExisting(profile: Profile, job: Job): Promise<AddJobResult> {
  // Primeira pessoa a adicionar fica registrada (RN-M5). Só preenche se estava vazio,
  // para não "roubar" a vaga de quem adicionou antes.
  await db
    .update(jobs)
    .set({ addedBy: profile.id })
    .where(and(eq(jobs.id, job.id), isNull(jobs.addedBy)));
  await ensureApplication(profile.id, job.id);
  researchLater(profile, job.id);

  const [match] = await db
    .select({ id: jobMatches.id })
    .from(jobMatches)
    .where(and(eq(jobMatches.jobId, job.id), eq(jobMatches.userId, profile.id)));

  let scored = Boolean(match);
  if (!match) {
    // Dar a nota gasta IA: conta como uma adição.
    const error = await limitError(profile.id, "manual_add");
    if (error) return { ok: false, error };
    await logAiRequest(profile.id, "manual_add");
    scored = await scoreRightAway(profile, job);
  }

  refresh(job.id);
  return { ok: true, kind: "saved", jobId: job.id, existing: true, scored };
}

// Passo 1: colei um link.
export async function addJobFromUrl(rawUrl: string): Promise<AddJobResult> {
  await requireUser();
  const ready = await requireEditableProfile();
  if (!ready.ok) return ready;
  const { profile } = ready;

  const url = jobUrlSchema.safeParse(typeof rawUrl === "string" ? rawUrl.trim() : rawUrl);
  if (!url.success) return { ok: false, error: "Link inválido." };

  const parsed = parseJobUrl(url.data);
  // Lever, LinkedIn, site da empresa...: não acessamos o link (RN-M2).
  if (!parsed) return { ok: true, kind: "needs_text", reason: NEEDS_TEXT_REASON };

  const [existing] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.source, parsed.source), eq(jobs.externalId, parsed.externalId)));
  if (existing) return openExisting(profile, existing);

  // Gupy não tem endpoint por id: se a ingestão não trouxe a vaga, só pelo texto.
  if (parsed.source === "gupy") {
    return { ok: true, kind: "needs_text", reason: GUPY_NEEDS_TEXT_REASON };
  }

  const error = await limitError(profile.id, "manual_add");
  if (error) return { ok: false, error };

  let fetched: NormalizedJob | null;
  try {
    fetched = await fetchGreenhouseJob(parsed.company, parsed.externalId);
  } catch (err) {
    console.error("[add-job] falha ao buscar no Greenhouse:", err);
    return { ok: false, error: "Não consegui buscar a vaga agora. Tente de novo em instantes." };
  }
  if (!fetched) return { ok: false, error: NOT_FOUND_ERROR }; // 404: nada é salvo (RN-M10)

  const job = await insertJobWithApplication(profile.id, fetched);
  await logAiRequest(profile.id, "manual_add");
  const scored = await scoreRightAway(profile, job);
  researchLater(profile, job.id);

  refresh(job.id);
  return { ok: true, kind: "saved", jobId: job.id, existing: false, scored };
}

const extractInputSchema = z.object({ url: jobUrlSchema, text: pastedTextSchema });

// Passo 2: colei o texto. A IA devolve os campos para eu conferir; nada é salvo aqui.
export async function extractJobFields(input: {
  url: string;
  text: string;
}): Promise<ExtractResult> {
  await requireUser();
  const ready = await requireEditableProfile();
  if (!ready.ok) return ready;

  const parsed = extractInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  // Extrair também gasta IA: limite próprio, para não dar para extrair sem parar.
  const error = await limitError(ready.profile.id, "manual_extract");
  if (error) return { ok: false, error };
  await logAiRequest(ready.profile.id, "manual_extract");

  try {
    const fields = await extractWithAi(parsed.data.text);
    if (fields) return { ok: true, fields };
  } catch (err) {
    console.error("[add-job] falha na extração:", err);
  }
  // Resposta inválida duas vezes, ou erro da API (RN-M10).
  return { ok: false, error: "Não consegui ler a vaga. Confira o texto ou preencha os campos." };
}

const saveManualInputSchema = z.object({
  url: jobUrlSchema,
  text: pastedTextSchema,
  fields: extractedJobSchema,
});

// Passo 3: conferi os campos e cliquei em "Salvar". Vira uma vaga `manual`,
// que só eu vejo (RN-M6).
export async function saveManualJob(input: {
  url: string;
  text: string;
  fields: ExtractedJob;
}): Promise<AddJobResult> {
  await requireUser();
  const ready = await requireEditableProfile();
  if (!ready.ok) return ready;
  const { profile } = ready;

  const parsed = saveManualInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { url, text, fields } = parsed.data;

  // RN-M3 para vagas manuais: o mesmo link colado de novo por mim abre a que já existe.
  const [existing] = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.source, "manual"), eq(jobs.addedBy, profile.id), eq(jobs.url, url)));
  if (existing) return openExisting(profile, existing);

  const error = await limitError(profile.id, "manual_add");
  if (error) return { ok: false, error };

  const job = await insertJobWithApplication(profile.id, {
    source: "manual",
    externalId: randomUUID(), // vaga manual não tem id de fonte: geramos um
    title: fields.title,
    company: fields.company,
    location: fields.location,
    workplaceType: fields.workplace_type,
    description: text,
    url,
    publishedAt: null, // não sabemos; as consultas usam fetched_at (= agora)
    isInternational: isOutsideBrazil(fields.location),
  });
  await logAiRequest(profile.id, "manual_add");
  const scored = await scoreRightAway(profile, job);
  researchLater(profile, job.id);

  refresh(job.id);
  return { ok: true, kind: "saved", jobId: job.id, existing: false, scored };
}
