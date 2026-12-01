import { createHash } from "node:crypto";
import { extractSkills, inferArea } from "@/lib/insights/skills";
import type { NewJob } from "@/lib/db/schema";
import type { JobSource, NormalizedJob, SearchQuery } from "@/lib/sources/types";

// Termos buscados na Gupy a cada execução.
export const DEFAULT_QUERY: SearchQuery = {
  terms: [
    "desenvolvedor",
    "programador",
    "desenvolvedor front-end",
    "desenvolvedor back-end",
    "full stack",
    "estágio desenvolvimento",
  ],
  sinceDays: 30,
};

// Hash do conteúdo que importa. Se não mudou, não precisamos regravar a vaga.
export function contentHash(job: NormalizedJob): string {
  return createHash("sha256")
    .update([job.title, job.company, job.location ?? "", job.description].join("\n"))
    .digest("hex");
}

// Vaga normalizada + dados calculados (skills, área, hash) = linha da tabela jobs.
export function toJobRow(job: NormalizedJob): NewJob {
  return {
    ...job,
    skills: extractSkills(`${job.title}\n${job.description}`),
    area: inferArea(job.title),
    contentHash: contentHash(job),
  };
}

// A mesma vaga pode aparecer em mais de um termo de busca: fica só uma.
export function dedupeJobs(jobs: NormalizedJob[]): NormalizedJob[] {
  const byKey = new Map<string, NormalizedJob>();
  for (const job of jobs) {
    byKey.set(`${job.source}:${job.externalId}`, job);
  }
  return [...byKey.values()];
}

export type SourceResult =
  | { source: string; ok: true; jobs: NormalizedJob[] }
  | { source: string; ok: false; error: string };

// Roda todas as fontes ao mesmo tempo. allSettled (e não all) garante que,
// se uma fonte falhar, as outras continuam e o erro aparece no resumo.
export async function fetchFromSources(
  sources: JobSource[],
  query: SearchQuery,
): Promise<SourceResult[]> {
  const results = await Promise.allSettled(sources.map((s) => s.fetchJobs(query)));

  return results.map((result, i) => {
    const source = sources[i].name;
    if (result.status === "fulfilled") {
      return { source, ok: true, jobs: dedupeJobs(result.value) };
    }
    const error = result.reason instanceof Error ? result.reason.message : String(result.reason);
    return { source, ok: false, error };
  });
}
