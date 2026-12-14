import "server-only";
import { and, count, desc, eq, gte, isNull, ne, or, sql, type SQL } from "drizzle-orm";
import { ARCHIVED_STATUS } from "@/lib/applications/status";
import { db } from "@/lib/db";
import { applications, jobMatches, jobs } from "@/lib/db/schema";
import type { JobFilters } from "./filters";
import { recentJobCondition } from "./run";

const PAGE_LIMIT = 100;

// Opções extras usadas pelo servidor MCP (a tela /vagas não usa).
type RankedJobsOptions = {
  sinceDays?: number; // só vagas publicadas (ou buscadas) nos últimos N dias
  limit?: number;
};

// Vagas do usuário com nota, da maior para a menor, aplicando os filtros da tela.
// Recebe o userId de quem chamou (a página pega da sessão com requireUser;
// o MCP pega do token).
export async function getRankedJobs(
  userId: string,
  filters: JobFilters,
  options: RankedJobsOptions = {},
) {
  // Vaga que eu adicionei à mão aparece mesmo se for antiga: fui eu que escolhi (§12.2).
  const recentOrMine = or(recentJobCondition, eq(jobs.addedBy, userId));
  const conditions: SQL[] = [eq(jobMatches.userId, userId)];
  if (recentOrMine) conditions.push(recentOrMine);
  // Vaga que eu marquei como "fechada" sai da lista (§12.7, RN-F2).
  // Sem candidatura (status null) continua aparecendo.
  const notClosed = or(isNull(applications.status), ne(applications.status, ARCHIVED_STATUS));
  if (notClosed) conditions.push(notClosed);
  if (options.sinceDays !== undefined) {
    conditions.push(
      gte(
        sql`coalesce(${jobs.publishedAt}, ${jobs.fetchedAt})`,
        sql`now() - make_interval(days => ${options.sinceDays})`,
      ),
    );
  }
  if (filters.fonte === "minhas") conditions.push(eq(jobs.addedBy, userId));
  else if (filters.fonte) conditions.push(eq(jobs.source, filters.fonte));
  if (filters.modelo) conditions.push(eq(jobs.workplaceType, filters.modelo));
  if (filters.origem) {
    conditions.push(eq(jobs.isInternational, filters.origem === "internacional"));
  }
  if (filters.min !== undefined) conditions.push(gte(jobMatches.score, filters.min));

  return db
    .select({
      id: jobs.id,
      title: jobs.title,
      company: jobs.company,
      location: jobs.location,
      workplaceType: jobs.workplaceType,
      url: jobs.url,
      source: jobs.source,
      addedBy: jobs.addedBy,
      isInternational: jobs.isInternational,
      publishedAt: jobs.publishedAt,
      score: jobMatches.score,
      reasons: jobMatches.reasons,
      missingSkills: jobMatches.missingSkills,
      skills: jobs.skills,
    })
    .from(jobMatches)
    .innerJoin(jobs, eq(jobs.id, jobMatches.jobId))
    // LEFT JOIN: traz a candidatura deste usuário, se existir. Não duplica linhas
    // por causa do UNIQUE (user_id, job_id) em applications.
    .leftJoin(
      applications,
      and(eq(applications.jobId, jobs.id), eq(applications.userId, userId)),
    )
    .where(and(...conditions))
    .orderBy(desc(jobMatches.score), desc(jobs.publishedAt))
    .limit(options.limit ?? PAGE_LIMIT);
}

export type RankedJob = Awaited<ReturnType<typeof getRankedJobs>>[number];

// Quantas notas o usuário tem no total (sem filtros). Serve para escolher
// a mensagem do estado vazio: "ainda sem notas" x "nada com esses filtros".
export async function countMatches(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(jobMatches)
    .where(eq(jobMatches.userId, userId));
  return row?.total ?? 0;
}
