import "server-only";
import { and, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jobMatches, jobs, type Profile } from "@/lib/db/schema";
import { visibleJobsCondition } from "@/lib/jobs/visibility";
import { JOB_WINDOW_DAYS } from "./constants";
import { passesPrefilter } from "./prefilter";
import { SCORE_MODEL, scoreJob } from "./score";

export { JOB_WINDOW_DAYS };

// Condição SQL das vagas "atuais" (ver JOB_WINDOW_DAYS).
export const recentJobCondition = gte(
  sql`coalesce(${jobs.publishedAt}, ${jobs.fetchedAt})`,
  sql`now() - make_interval(days => ${JOB_WINDOW_DAYS})`,
);

// Limite de vagas avaliadas pela IA por usuário em cada execução (custo).
export function getMaxScoresPerRun(): number {
  const value = Number(process.env.MAX_SCORES_PER_RUN);
  return Number.isInteger(value) && value > 0 ? value : 30;
}

export type MatchRunSummary = {
  candidates: number; // vagas recentes ainda sem nota
  prefiltered: number; // quantas passaram no pré-filtro
  scored: number; // notas salvas
  failed: number; // vagas puladas por erro ou resposta inválida
};

// Calcula as notas que faltam para um usuário:
// vagas recentes sem nota → pré-filtro → IA (até `limit` vagas) → salva em job_matches.
// `deadline` (timestamp em ms) faz parar antes do tempo máximo da função na Vercel.
export async function scoreJobsForUser(
  profile: Profile,
  { limit = getMaxScoresPerRun(), deadline = Infinity } = {},
): Promise<MatchRunSummary> {
  // LEFT JOIN + "match é nulo" = vagas que ainda não têm nota deste usuário.
  const candidates = await db
    .select({
      id: jobs.id,
      title: jobs.title,
      company: jobs.company,
      location: jobs.location,
      workplaceType: jobs.workplaceType,
      description: jobs.description,
      skills: jobs.skills,
    })
    .from(jobs)
    .leftJoin(
      jobMatches,
      and(eq(jobMatches.jobId, jobs.id), eq(jobMatches.userId, profile.id)),
    )
    .where(and(isNull(jobMatches.id), recentJobCondition, visibleJobsCondition(profile.id)))
    .orderBy(desc(sql`coalesce(${jobs.publishedAt}, ${jobs.fetchedAt})`));

  const toScore = candidates.filter((job) => passesPrefilter(job, profile));
  const summary: MatchRunSummary = {
    candidates: candidates.length,
    prefiltered: toScore.length,
    scored: 0,
    failed: 0,
  };

  // Uma vaga por vez: mais simples de entender e não estoura o rate limit da API.
  for (const job of toScore.slice(0, limit)) {
    if (Date.now() > deadline) break;

    try {
      const result = await scoreJob(profile, job);
      if (!result) {
        summary.failed++;
        continue;
      }
      await db
        .insert(jobMatches)
        .values({
          userId: profile.id,
          jobId: job.id,
          score: result.score,
          reasons: result.reasons,
          missingSkills: result.missing_skills,
          model: SCORE_MODEL,
        })
        // Se outra execução já salvou esta nota ao mesmo tempo, mantém a que existe.
        .onConflictDoNothing();
      summary.scored++;
    } catch (error) {
      // Falha numa vaga não pode derrubar as outras.
      console.error(`[match] erro ao avaliar "${job.title}":`, error);
      summary.failed++;
    }
  }

  return summary;
}

// Apaga as notas do usuário. Usado quando ele edita o perfil:
// as notas antigas foram calculadas com o perfil anterior.
export async function clearMatchesForUser(userId: string): Promise<void> {
  await db.delete(jobMatches).where(eq(jobMatches.userId, userId));
}
