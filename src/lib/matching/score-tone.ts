// Faixa de cor da nota (0–100): alta ≥ 80, média 60–79, baixa < 60.
// Fica fora do componente para o Vitest testar sem carregar o React.
export type ScoreTone = "high" | "mid" | "low";

export function scoreTone(score: number): ScoreTone {
  if (score >= 80) return "high";
  if (score >= 60) return "mid";
  return "low";
}
