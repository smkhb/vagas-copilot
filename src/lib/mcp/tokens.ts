import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { mcpTokens } from "@/lib/db/schema";
import { generateToken, hashToken } from "./token";

// Cria (ou substitui) o token do usuário e devolve o token em texto puro.
// É a ÚNICA vez que o texto puro existe: depois disso só temos o hash.
export async function createTokenForUser(userId: string): Promise<string> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const now = new Date();

  // Upsert: se o usuário já tinha token, troca o hash (o antigo para de funcionar).
  await db
    .insert(mcpTokens)
    .values({ userId, tokenHash, createdAt: now })
    .onConflictDoUpdate({
      target: mcpTokens.userId,
      set: { tokenHash, createdAt: now, lastUsedAt: null },
    });

  return token;
}

export async function revokeTokenForUser(userId: string): Promise<void> {
  await db.delete(mcpTokens).where(eq(mcpTokens.userId, userId));
}

// Datas do token do usuário (para mostrar em /perfil), ou null se não tem token.
export async function getTokenInfo(userId: string) {
  const [row] = await db
    .select({ createdAt: mcpTokens.createdAt, lastUsedAt: mcpTokens.lastUsedAt })
    .from(mcpTokens)
    .where(eq(mcpTokens.userId, userId))
    .limit(1);
  return row ?? null;
}

// Descobre de quem é o token. Buscamos pelo HASH: o token em si nunca vai para o banco.
// Não precisa de comparação em tempo constante aqui: quem ataca controla o token,
// não o hash, então medir o tempo da consulta não revela nada útil.
export async function findUserIdByToken(token: string): Promise<string | null> {
  const [row] = await db
    .update(mcpTokens)
    .set({ lastUsedAt: new Date() })
    .where(eq(mcpTokens.tokenHash, hashToken(token)))
    .returning({ userId: mcpTokens.userId });
  return row?.userId ?? null;
}
