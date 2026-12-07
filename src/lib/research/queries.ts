import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { jobResearch, type JobResearch } from "@/lib/db/schema";

// CORE (RN-P5): a pesquisa é sempre lida filtrando pelo dono. O Drizzle ignora o
// RLS, então este filtro por user_id é o que impede ver a pesquisa de outra pessoa.
// Quem chama já garantiu que a vaga é visível (getJobDetail devolve 404 se não for).
export async function getMyJobResearch(userId: string, jobId: string): Promise<JobResearch | null> {
  const [row] = await db
    .select()
    .from(jobResearch)
    .where(and(eq(jobResearch.userId, userId), eq(jobResearch.jobId, jobId)))
    .limit(1);
  return row ?? null;
}
