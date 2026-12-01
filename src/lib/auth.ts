import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string | undefined;
};

// Devolve o usuário logado ou manda para a landing.
// Use em toda página e action que precisa de login: o proxy.ts sozinho não basta.
export async function requireUser(): Promise<CurrentUser> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) {
    redirect("/");
  }

  return { id: data.claims.sub, email: data.claims.email };
}
