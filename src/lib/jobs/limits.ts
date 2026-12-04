// Limite de vagas adicionadas à mão por usuário por dia (§12.2, RN-M11).
// Cada adição gasta IA (extração e/ou nota), então o limite controla o custo.
export const DEFAULT_MAX_MANUAL_ADDS_PER_DAY = 20;

// Lê MAX_MANUAL_ADDS_PER_DAY do ambiente. Valor ausente ou inválido → padrão.
export function getMaxManualAddsPerDay(raw = process.env.MAX_MANUAL_ADDS_PER_DAY): number {
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_MAX_MANUAL_ADDS_PER_DAY;
}

// `usedToday` = quantas já foram feitas nas últimas 24 h. Bloqueia a partir do limite:
// com limite 20 e 20 feitas, a 21ª é recusada.
export function isOverDailyLimit(usedToday: number, max: number): boolean {
  return usedToday >= max;
}
