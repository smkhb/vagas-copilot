import "server-only";
import { and, count, desc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { applications, jobMatches, jobs } from "@/lib/db/schema";
import { visibleJobsCondition } from "@/lib/jobs/visibility";

// Todas as consultas recebem o userId de quem chamou (a página pega da sessão
// com requireUser) e filtram por ele: a conexão do Drizzle ignora o RLS.

// Uma vaga com a nota e a candidatura do usuário (se existirem). Para /vagas/[id].
export async function getJobDetail(userId: string, jobId: string) {
  const [row] = await db
    .select({
      job: jobs,
      match: {
        score: jobMatches.score,
        reasons: jobMatches.reasons,
        missingSkills: jobMatches.missingSkills,
      },
      application: applications,
    })
    .from(jobs)
    .leftJoin(jobMatches, and(eq(jobMatches.jobId, jobs.id), eq(jobMatches.userId, userId)))
    .leftJoin(
      applications,
      and(eq(applications.jobId, jobs.id), eq(applications.userId, userId)),
    )
    // Vaga manual de outro usuário não aparece: a página mostra 404 (RN-M6).
    .where(and(eq(jobs.id, jobId), visibleJobsCondition(userId)))
    .limit(1);
  return row ?? null;
}

export type JobDetail = NonNullable<Awaited<ReturnType<typeof getJobDetail>>>;

// Candidaturas do usuário para o kanban, as mexidas mais recentemente primeiro.
export async function getMyApplications(userId: string) {
  return db
    .select({
      id: applications.id,
      status: applications.status,
      appliedAt: applications.appliedAt,
      jobId: jobs.id,
      title: jobs.title,
      company: jobs.company,
      score: jobMatches.score,
    })
    .from(applications)
    .innerJoin(jobs, eq(jobs.id, applications.jobId))
    .leftJoin(
      jobMatches,
      and(eq(jobMatches.jobId, jobs.id), eq(jobMatches.userId, userId)),
    )
    .where(eq(applications.userId, userId))
    .orderBy(desc(applications.updatedAt));
}

export type ApplicationCard = Awaited<ReturnType<typeof getMyApplications>>[number];

// Ids das vagas que o usuário já salvou (para o botão "Salvar" de /vagas).
export async function getSavedJobIds(userId: string): Promise<Set<string>> {
  const rows = await db
    .select({ jobId: applications.jobId })
    .from(applications)
    .where(eq(applications.userId, userId));
  return new Set(rows.map((r) => r.jobId));
}

// Quantas candidaturas estão no quadro (sem as fechadas), para a barra lateral.
// Só conta: não traz as linhas nem faz join, então é barata em toda página.
export async function countMyApplications(userId: string): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(applications)
    .where(and(eq(applications.userId, userId), ne(applications.status, "fechada")));
  return row?.total ?? 0;
}
