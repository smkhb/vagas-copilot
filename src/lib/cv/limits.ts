import { readLimit } from "@/lib/research/limits";

// Nota curta sobre o projeto (RN-C1) e tamanho máximo do CV salvo/editado.
// Ficam aqui (e não em tailor.ts) porque o componente do navegador também usa,
// e tailor.ts importa o SDK da Anthropic, que só pode rodar no servidor.
export const MAX_PROJECT_NOTE_CHARS = 500;
export const MAX_TAILORED_CV_CHARS = 10_000;

// Limite diário do "Gerar CV para esta vaga" (§12.4, RN-C8).
export const DEFAULT_MAX_TAILORED_CV_PER_DAY = 5;

export function getMaxTailoredCvPerDay(raw = process.env.MAX_TAILORED_CV_PER_DAY): number {
  return readLimit(raw, DEFAULT_MAX_TAILORED_CV_PER_DAY);
}
