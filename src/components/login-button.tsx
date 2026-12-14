"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

// O erro que volta do callback (?erro=login) é mostrado pelo LoginErrorToast.
export function LoginButton({
  variant = "default",
  className,
}: {
  variant?: "default" | "outline";
  className?: string;
}) {
  const [loading, setLoading] = useState(false);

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
    <Button
      size="lg"
      variant={variant}
      className={className}
      onClick={handleLogin}
      disabled={loading}
    >
      {loading ? "Abrindo o GitHub…" : "Entrar com GitHub"}
    </Button>
  );
}
