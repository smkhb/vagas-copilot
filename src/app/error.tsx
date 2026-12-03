"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Mostrada quando uma página quebra. Precisa ser Client Component.
// "retry" busca e renderiza a página de novo, sem recarregar o navegador.
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">Algo deu errado</h1>
      <p className="text-muted-foreground">Tente de novo. Se continuar, volte mais tarde.</p>
      <Button onClick={() => retry()}>Tentar de novo</Button>
    </main>
  );
}
