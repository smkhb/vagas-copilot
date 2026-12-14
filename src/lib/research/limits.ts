// Limites diários da pesquisa da vaga (§12.3, RN-P7). A busca web é a mais cara
// (paga por busca + tokens dos resultados), por isso tem o menor limite.
export const DEFAULT_MAX_WEB_RESEARCH_PER_DAY = 3;
export const DEFAULT_MAX_PASTED_RESEARCH_PER_DAY = 10;
// Modo "vaga" (§12.6, RN-A6): sem busca, mais barato; igual a MAX_MANUAL_ADDS_PER_DAY.
export const DEFAULT_MAX_AUTO_RESEARCH_PER_DAY = 20;

// Lê um inteiro positivo do ambiente. Valor ausente ou inválido → padrão.
export function readLimit(raw: string | undefined, fallback: number): number {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : fallback;
}

export function getMaxWebResearchPerDay(raw = process.env.MAX_WEB_RESEARCH_PER_DAY): number {
  return readLimit(raw, DEFAULT_MAX_WEB_RESEARCH_PER_DAY);
}

export function getMaxPastedResearchPerDay(raw = process.env.MAX_PASTED_RESEARCH_PER_DAY): number {
  return readLimit(raw, DEFAULT_MAX_PASTED_RESEARCH_PER_DAY);
}

export function getMaxAutoResearchPerDay(raw = process.env.MAX_AUTO_RESEARCH_PER_DAY): number {
  return readLimit(raw, DEFAULT_MAX_AUTO_RESEARCH_PER_DAY);
}
