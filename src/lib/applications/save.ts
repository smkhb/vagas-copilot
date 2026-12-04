import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { applications, jobs } from "@/lib/db/schema";
import { visibleJobsCondition } from "@/lib/jobs/visibility";

// Garante que existe uma candidatura (status "salva") para a vaga e devolve o id.
// Se já existir, não mexe em nada.
export async function ensureApplication(userId: string, jobId: string): Promise<string> {
  await db.insert(applications).values({ userId, jobId }).onConflictDoNothing();
  const [row] = await db
    .select({ id: applications.id })
    .from(applications)
    .where(and(eq(applications.userId, userId), eq(applications.jobId, jobId)));
  return row.id;
}

// A vaga existe e este usuário pode vê-la? Vaga manual de outra pessoa conta
// como inexistente: quem chamou devolve "não encontrada" (404), nunca "proibido".
export async function jobExists(userId: string, jobId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: jobs.id })
    .from(jobs)
    .where(and(eq(jobs.id, jobId), visibleJobsCondition(userId)));
  return Boolean(row);
}
