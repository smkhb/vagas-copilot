export type SourceName = "gupy" | "greenhouse" | "lever" | "manual";

export type SearchQuery = {
  // Termos de busca (usados pela Gupy; o Greenhouse lista todas as vagas das empresas).
  terms: string[];
  // Só traz vagas publicadas nos últimos N dias.
  sinceDays: number;
};

// Formato comum de vaga, igual para todas as fontes.
// Skills, área e hash são calculados depois, na ingestão (src/lib/ingest.ts).
export type NormalizedJob = {
  source: SourceName;
  externalId: string;
  title: string;
  company: string;
  location: string | null;
  workplaceType: "remoto" | "hibrido" | "presencial" | null;
  description: string; // texto simples, sem HTML
  url: string;
  publishedAt: Date | null;
  isInternational: boolean;
};

// Todo adapter de fonte implementa esta interface.
export interface JobSource {
  name: SourceName;
  fetchJobs(query: SearchQuery): Promise<NormalizedJob[]>;
}
