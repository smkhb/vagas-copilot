import "server-only";
import { eq } from "drizzle-orm";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { profiles, type Profile } from "@/lib/db/schema";

// Perfil do usuário logado, ou null se ele ainda não fez o onboarding.
// O id vem da sessão (requireUser), nunca de um parâmetro: assim ninguém
// consegue pedir o perfil de outra pessoa.
export async function getMyProfile(): Promise<Profile | null> {
  const user = await requireUser();
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, user.id))
    .limit(1);
  return profile ?? null;
}

// Perfil por id, para quem NÃO tem sessão do navegador (o servidor MCP, que
// descobre o id pelo token). Nunca passe aqui um id vindo do usuário.
export async function getProfileById(userId: string): Promise<Profile | null> {
  const [profile] = await db.select().from(profiles).where(eq(profiles.id, userId)).limit(1);
  return profile ?? null;
}
