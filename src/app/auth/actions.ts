"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// Botão "Ver demo": entra na conta demo, que é compartilhada por todos os visitantes.
// O e-mail e a senha ficam só no servidor (variáveis de ambiente), nunca no navegador.
// O cadastro público continua fechado: essa conta foi criada à mão no painel do Supabase.
export async function signInDemo() {
  const email = process.env.DEMO_EMAIL;
  const password = process.env.DEMO_PASSWORD;
  if (!email || !password) redirect("/?erro=demo");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error("[demo] falha no login:", error.message);
    redirect("/?erro=demo");
  }

  redirect("/vagas");
}
