import "server-only";
import { ne, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { jobs, type NewJob } from "@/lib/db/schema";

const BATCH_SIZE = 200;

// Insere vagas novas e atualiza as que mudaram, em lotes.
// "Mudou" = o content_hash é diferente; vagas iguais nem são regravadas.
// Devolve quantas linhas foram realmente inseridas ou atualizadas.
export async function upsertJobs(rows: NewJob[]): Promise<number> {
  let saved = 0;

  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    const batch = rows.slice(i, i + BATCH_SIZE);
    const result = await db
      .insert(jobs)
      .values(batch)
      .onConflictDoUpdate({
        target: [jobs.source, jobs.externalId],
        // "excluded" é a linha que tentamos inserir e bateu no UNIQUE.
        // added_by fica de fora de propósito: a ingestão não pode apagar quem
        // adicionou a vaga à mão (§12.2, RN-M8).
        set: {
          title: sql`excluded.title`,
          company: sql`excluded.company`,
          location: sql`excluded.location`,
          workplaceType: sql`excluded.workplace_type`,
          description: sql`excluded.description`,
          url: sql`excluded.url`,
          publishedAt: sql`excluded.published_at`,
          skills: sql`excluded.skills`,
          area: sql`excluded.area`,
          isInternational: sql`excluded.is_international`,
          contentHash: sql`excluded.content_hash`,
          fetchedAt: sql`now()`,
        },
        setWhere: ne(jobs.contentHash, sql`excluded.content_hash`),
      })
      .returning({ id: jobs.id });
    saved += result.length;
  }

  return saved;
}
