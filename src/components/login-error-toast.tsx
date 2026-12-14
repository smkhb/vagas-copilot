"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

// O callback de login manda para "/?erro=login" (ou "/?erro=demo") quando algo
// dá errado. Fica separado do LoginButton porque a landing tem dois botões de
// entrar: se cada um lesse a URL, o mesmo erro apareceria duas vezes.
export function LoginErrorToast() {
  const searchParams = useSearchParams();

  useEffect(() => {
    const erro = searchParams.get("erro");
    // O `id` faz o sonner trocar o toast em vez de empilhar outro igual (em
    // desenvolvimento o React roda o efeito duas vezes).
    if (erro === "login")
      toast.error("Não foi possível entrar. Tente de novo.", {
        id: "erro-login",
      });
    if (erro === "demo")
      toast.error("O modo demo está indisponível agora.", { id: "erro-login" });
  }, [searchParams]);

  return null;
}
