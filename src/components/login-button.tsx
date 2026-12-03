"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function LoginButton({ variant = "default" }: { variant?: "default" | "outline" }) {
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();

  // O callback manda para "/?erro=login" (ou "/?erro=demo") quando algo dá errado.
  useEffect(() => {
    const erro = searchParams.get("erro");
    if (erro === "login") toast.error("Não foi possível entrar. Tente de novo.");
    if (erro === "demo") toast.error("O modo demo está indisponível agora.");
  }, [searchParams]);

  async function handleLogin() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    // Se deu certo, o navegador já foi para o GitHub. Só chegamos aqui com erro.
    if (error) {
      toast.error("Não foi possível abrir o login do GitHub.");
      setLoading(false);
    }
  }

  return (
    <Button size="lg" variant={variant} onClick={handleLogin} disabled={loading}>
      {loading ? "Abrindo o GitHub…" : "Entrar com GitHub"}
    </Button>
  );
}
