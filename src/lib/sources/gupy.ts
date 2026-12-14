import { z } from "zod";
import { htmlToText } from "@/lib/insights/skills";
import { fetchJson, sleep } from "./http";
import type { JobSource, NormalizedJob } from "./types";

// API não oficial: é a mesma que o portal portal.gupy.io usa no navegador.
// Pode mudar sem aviso — por isso a validação com Zod e os testes com fixture.
const BASE_URL = "https://portal.gupy.io/api/job-search/jobs";
const PAGE_SIZE = 100;
const MAX_PAGES_PER_TERM = 3;

// Só os campos que usamos. Campos a mais na resposta são ignorados.
const gupyJobSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullish(),
  careerPageName: z.string().nullish(),
  workplaceType: z.string().nullish(),
  city: z.string().nullish(),
  state: z.string().nullish(),
  jobUrl: z.string(),
  publishedDate: z.string().nullish(),
});

const gupyResponseSchema = z.object({
  data: z.array(gupyJobSchema),
});

type GupyJob = z.infer<typeof gupyJobSchema>;

const WORKPLACE_TYPES: Record<string, NormalizedJob["workplaceType"]> = {
  remote: "remoto",
  hybrid: "hibrido",
  "on-site": "presencial",
};

export function toNormalizedJob(job: GupyJob): NormalizedJob {
  const location = [job.city, job.state].filter(Boolean).join(", ");
  return {
    source: "gupy",
    externalId: String(job.id),
    title: job.name.trim(),
    company: job.careerPageName?.trim() || "Empresa confidencial",
    location: location || null,
    workplaceType: WORKPLACE_TYPES[job.workplaceType ?? ""] ?? null,
    description: htmlToText(job.description ?? ""),
    url: job.jobUrl,
    publishedAt: job.publishedDate ? new Date(job.publishedDate) : null,
    isInternational: false, // a Gupy é usada por empresas brasileiras
  };
}

// `deadline` (timestamp em ms) vem da rota de ingestão: o retry não dorme além dele (§12.5).
export function createGupySource({ delayMs = 1_000, deadline = Infinity } = {}): JobSource {
  return {
    name: "gupy",
    async fetchJobs({ terms, sinceDays }) {
      const since = Date.now() - sinceDays * 24 * 60 * 60 * 1000;
      const jobs: NormalizedJob[] = [];

      for (const term of terms) {
        for (let page = 0; page < MAX_PAGES_PER_TERM; page++) {
          const params = new URLSearchParams({
            jobName: term,
            limit: String(PAGE_SIZE),
            offset: String(page * PAGE_SIZE),
          });
          let json: unknown;
          try {
            json = await fetchJson(`${BASE_URL}?${params}`, { deadline });
          } catch (error) {
            // Um termo com problema não descarta as vagas dos outros (RN-R7).
            // Erro de formato (Zod, abaixo) continua derrubando a fonte: é a API que mudou.
            console.error(`[gupy] falha no termo "${term}":`, error);
            break;
          } finally {
            await sleep(delayMs); // no máximo 1 requisição por segundo
          }

          const { data } = gupyResponseSchema.parse(json);
          const recent = data
            .map(toNormalizedJob)
            .filter((job) => !job.publishedAt || job.publishedAt.getTime() >= since);
          jobs.push(...recent);

          // A API devolve da vaga mais nova para a mais antiga: se a página veio
          // incompleta ou já chegou em vagas antigas, não há por que continuar.
          const reachedOldJobs = recent.length < data.length;
          if (data.length < PAGE_SIZE || reachedOldJobs) break;
        }
      }

      return jobs;
    },
  };
}
