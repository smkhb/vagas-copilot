import { z } from "zod";
import {
  BRAZIL_FRIENDLY_LOCATION,
  isOutsideBrazil,
  GREENHOUSE_COMPANIES,
  type GreenhouseCompany,
} from "@/config/companies";
import { htmlToText } from "@/lib/insights/skills";
import { fetchJson, HttpError, sleep } from "./http";
import type { JobSource, NormalizedJob } from "./types";

// Empresas de fora deixam a mesma vaga aberta por meses: olhamos mais para trás.
const INTERNATIONAL_SINCE_DAYS = 60;

// API oficial e pública de leitura do Greenhouse (não precisa de chave).
const boardUrl = (token: string) =>
  `https://boards-api.greenhouse.io/v1/boards/${token}/jobs?content=true`;

// Uma vaga só (§12.2). Esse endpoint já traz o `content` sem precisar de ?content=true.
const jobUrl = (token: string, id: string) =>
  `https://boards-api.greenhouse.io/v1/boards/${token}/jobs/${id}`;

const greenhouseJobSchema = z.object({
  id: z.number(),
  company_name: z.string().nullish(),
  title: z.string(),
  absolute_url: z.string(),
  location: z.object({ name: z.string().nullish() }).nullish(),
  content: z.string().nullish(), // HTML escapado
  first_published: z.string().nullish(),
  updated_at: z.string().nullish(),
});

const greenhouseResponseSchema = z.object({
  jobs: z.array(greenhouseJobSchema),
});

type GreenhouseJob = z.infer<typeof greenhouseJobSchema>;

// O Greenhouse não tem um campo de modelo de trabalho: deduzimos pelo local.
function inferWorkplaceType(location: string): NormalizedJob["workplaceType"] {
  if (/remote|remoto|home based/i.test(location)) return "remoto";
  if (/hybrid|h[ií]brido/i.test(location)) return "hibrido";
  return null;
}

export function toNormalizedJob(job: GreenhouseJob, company: GreenhouseCompany): NormalizedJob {
  const location = job.location?.name?.trim() || null;
  const published = job.first_published ?? job.updated_at;
  return {
    source: "greenhouse",
    externalId: String(job.id),
    title: job.title.trim(),
    company: company.name,
    location,
    workplaceType: location ? inferWorkplaceType(location) : null,
    description: htmlToText(job.content ?? ""),
    url: job.absolute_url,
    publishedAt: published ? new Date(published) : null,
    isInternational: company.international,
  };
}

// Empresas internacionais: só vagas abertas para quem está no Brasil.
function isRelevantLocation(job: NormalizedJob): boolean {
  if (!job.isInternational) return true;
  return BRAZIL_FRIENDLY_LOCATION.test(job.location ?? "");
}

// Busca uma vaga pelo token da empresa e pelo id, os dois tirados do link (§12.2, RN-M1).
// Devolve null se a vaga não existe mais (404): quem chamou mostra "vaga encerrada".
// Erros de rede e 5xx sobem como exceção.
export async function fetchGreenhouseJob(
  token: string,
  id: string,
  companies: GreenhouseCompany[] = GREENHOUSE_COMPANIES,
): Promise<NormalizedJob | null> {
  let json: unknown;
  try {
    json = await fetchJson(jobUrl(token, id), { timeoutMs: 20_000 });
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) return null;
    throw error;
  }
  const job = greenhouseJobSchema.parse(json);

  // Empresa que acompanhamos: usa o nome e o flag da config.
  // Empresa nova: o nome vem da API, e ela é internacional se o local não for no Brasil.
  const known = companies.find((c) => c.token === token);
  const company: GreenhouseCompany = known ?? {
    token,
    name: job.company_name?.trim() || token,
    international: isOutsideBrazil(job.location?.name?.trim() || null),
  };
  return toNormalizedJob(job, company);
}

// `deadline` (timestamp em ms) vem da rota de ingestão: o retry não dorme além dele (§12.5).
export function createGreenhouseSource({
  companies = GREENHOUSE_COMPANIES,
  delayMs = 1_000,
  deadline = Infinity,
} = {}): JobSource {
  return {
    name: "greenhouse",
    async fetchJobs({ sinceDays }) {
      const jobs: NormalizedJob[] = [];

      for (const company of companies) {
        const days = company.international
          ? Math.max(sinceDays, INTERNATIONAL_SINCE_DAYS)
          : sinceDays;
        const since = Date.now() - days * 24 * 60 * 60 * 1000;
        try {
          const json = await fetchJson(boardUrl(company.token), { timeoutMs: 20_000, deadline });
          const { jobs: raw } = greenhouseResponseSchema.parse(json);
          const relevant = raw
            .map((job) => toNormalizedJob(job, company))
            .filter(isRelevantLocation)
            .filter((job) => !job.publishedAt || job.publishedAt.getTime() >= since);
          jobs.push(...relevant);
        } catch (error) {
          // Uma empresa com problema (token mudou, API fora) não derruba as outras.
          console.error(`[greenhouse] falha em ${company.token}:`, error);
        }
        await sleep(delayMs); // no máximo 1 requisição por segundo
      }

      return jobs;
    },
  };
}
