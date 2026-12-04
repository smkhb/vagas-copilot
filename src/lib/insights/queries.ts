import "server-only";
import { and, inArray, ne, sql } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { jobs } from "@/lib/db/schema";
import type { MarketJob } from "./gaps";
import type { JobArea } from "./skills";

// Tag do cache do mercado. A rota de ingestão invalida essa tag quando chegam vagas novas.
export const MARKET_CACHE_TAG = "mercado";

// Vagas publicadas nos últimos 30 dias nas áreas pedidas (null = todas).
// "use cache": o resultado fica guardado e é reaproveitado por 1 dia. Ele não
// depende de quem pede, só das áreas, então quem tem as mesmas áreas usa o mesmo cache.
export async function getMarketJobs(areas: JobArea[] | null): Promise<MarketJob[]> {
  "use cache";
  cacheLife("days");
  cacheTag(MARKET_CACHE_TAG);

  // Algumas vagas não trazem data de publicação: aí vale a data em que as buscamos.
  const recent = sql`coalesce(${jobs.publishedAt}, ${jobs.fetchedAt}) >= now() - interval '30 days'`;

  // Vagas coladas à mão não entram: são escolhas de um usuário, não o retrato do mercado (RN-M9).
  const fromSearch = ne(jobs.source, "manual");

  return db
    .select({ title: jobs.title, skills: jobs.skills, isInternational: jobs.isInternational })
    .from(jobs)
    .where(and(recent, fromSearch, areas ? inArray(jobs.area, areas) : undefined));
}
