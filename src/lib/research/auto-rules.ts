// Regras da pesquisa automática (§12.6). Pura, sem banco: dá para testar sozinha.

// Abaixo disso a descrição não tem conteúdo para resumir a empresa e a vaga (RN-A5).
export const MIN_DESCRIPTION_CHARS = 200;

export type AutoResearchInput = {
  isDemo: boolean;
  descriptionLength: number;
  usedToday: number; // pesquisas "pesquisa_auto" nas últimas 24 h
  maxPerDay: number;
  hasResearch: boolean; // já existe pesquisa (de qualquer modo) desta vaga
};

// RN-A5 e RN-A6: só gera se nenhuma regra mandar pular.
export function shouldAutoResearch(input: AutoResearchInput): boolean {
  if (input.isDemo) return false;
  if (input.descriptionLength < MIN_DESCRIPTION_CHARS) return false;
  if (input.hasResearch) return false; // RN-A2: nunca gasta IA à toa
  if (input.usedToday >= input.maxPerDay) return false;
  return true;
}
