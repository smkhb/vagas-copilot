import { z } from "zod";
import type { MarketJob, SkillStat } from "./gaps";

// Recortes da tela /mercado. Nenhuma query nova: tudo sai das vagas e das
// estatísticas que a página já tem.

export type Origin = "nacional" | "internacional";

export const TOP_SKILLS = 20; // "Seu encaixe": de quantas das mais pedidas
export const TABLE_ROWS = 15; // linhas da tabela antes de "Ver todas"
const NEXT_GAPS = 6; // itens em "Próximas lacunas"
const TO_STUDY = 3; // cards de "Estude primeiro"

const paramsSchema = z.object({
  origem: z.enum(["nacional", "internacional"]).optional().catch(undefined),
  todas: z.literal("1").optional().catch(undefined),
});

type SearchParams = Record<string, string | string[] | undefined>;

// Lê ?origem=nacional|internacional e ?todas=1. Valor inválido vira "não informado".
export function parseMarketParams(searchParams: SearchParams): {
  origem?: Origin;
  showAll: boolean;
} {
  const first = (key: string) => {
    const value = searchParams[key];
    return Array.isArray(value) ? value[0] : value;
  };
  const parsed = paramsSchema.parse({
    origem: first("origem"),
    todas: first("todas"),
  });
  return { origem: parsed.origem, showAll: parsed.todas === "1" };
}

// Monta o link da tela mantendo os outros parâmetros.
export function marketHref(
  origem: Origin | undefined,
  showAll: boolean,
): string {
  const params = new URLSearchParams();
  if (origem) params.set("origem", origem);
  if (showAll) params.set("todas", "1");
  const query = params.toString();
  return query ? `/mercado?${query}` : "/mercado";
}

// Sem origem = todas as vagas.
export function filterByOrigin(
  jobs: MarketJob[],
  origem: Origin | undefined,
): MarketJob[] {
  if (!origem) return jobs;
  const international = origem === "internacional";
  return jobs.filter((job) => job.isInternational === international);
}

// Quantas das skills mais pedidas o perfil tem. `skills` já vem da mais pedida
// para a menos pedida (computeSkillGaps). Se há menos de 20, o total é o que há.
export function marketFit(skills: SkillStat[]): {
  have: number;
  total: number;
} {
  const top = skills.slice(0, TOP_SKILLS);
  return { have: top.filter((s) => s.hasSkill).length, total: top.length };
}

// As skills que faltam depois das 3 de "Estude primeiro".
export function nextGaps(skills: SkillStat[]): SkillStat[] {
  return skills
    .filter((s) => !s.hasSkill)
    .slice(TO_STUDY, TO_STUDY + NEXT_GAPS);
}
