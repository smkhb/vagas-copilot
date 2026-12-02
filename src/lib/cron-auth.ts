import "server-only";
import { timingSafeEqual } from "node:crypto";

// As rotas de cron só funcionam com o header "Authorization: Bearer <CRON_SECRET>".
// Compara em tempo constante para não "vazar" o segredo pela demora da resposta.
export function isCronAuthorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
