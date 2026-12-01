import "server-only";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | undefined;
};

// Devolve o usuário logado ou manda para a landing.
// Use em toda página e action que precisa de login: o proxy.ts sozinho não basta.
export async function requireUser(): Promise<CurrentUser> {
  // Validar a sessão compara a validade do token com o relógio (Date.now()).
  // connection() avisa o Next que isso só pode rodar numa requisição real,
  // nunca durante o pré-render da página.
  await connection();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/");
  }

  return { id: data.claims.sub, email: data.claims.email };
}
