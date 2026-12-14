"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SectionLabel } from "@/components/section-label";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { generateMcpToken, revokeMcpToken } from "./actions";

// Fuso fixo para o servidor e o navegador formatarem a data igual (evita erro de hidratação).
function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "short",
  });
}

// Card do token pessoal do MCP. O token aparece UMA vez, logo depois de gerar;
// ao recarregar a página ele some (o servidor só tem o hash).
// canGenerate = false no modo demo.
export function McpTokenCard({
  hasToken,
  lastUsedAt,
  canGenerate,
}: {
  hasToken: boolean;
  lastUsedAt: string | null;
  canGenerate: boolean;
}) {
  const [newToken, setNewToken] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function generate() {
    if (hasToken && !confirmReplace()) return;
    startTransition(async () => {
      const result = await generateMcpToken();
      if (!result.ok) return void toast.error(result.error);
      setNewToken(result.token);
    });
  }

  function revoke() {
    startTransition(async () => {
      await revokeMcpToken();
      setNewToken(null);
      toast.success("Token revogado.");
    });
  }

  const command = newToken
    ? `claude mcp add --transport http vagas ${window.location.origin}/api/mcp --header "Authorization: Bearer ${newToken}"`
    : null;

  return (
    <Card>
      <CardHeader>
        <SectionLabel>Acesso pelo Claude (MCP)</SectionLabel>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="text-muted-foreground">
          Conecte o Claude ao app e pergunte em linguagem natural, por exemplo: &quot;quais vagas
          acima de 80 saíram hoje?&quot;.
        </p>

        {!canGenerate && <p className="text-muted-foreground">Desativado no modo demo.</p>}

        {canGenerate && (
          <div className="flex flex-wrap gap-2">
            {/* Secundário de destaque: a ação primária do /perfil é a análise do CV. */}
            <Button
              variant="outline"
              className={
                hasToken
                  ? "h-10 px-3.5 pointer-coarse:h-11"
                  : "h-10 border-transparent bg-primary-soft px-3.5 text-primary-soft-foreground hover:bg-primary-soft/80 pointer-coarse:h-11 dark:border-transparent dark:bg-primary-soft dark:hover:bg-primary-soft/80"
              }
              disabled={isPending}
              onClick={generate}
            >
              {hasToken ? "Gerar novo token" : "Gerar token"}
            </Button>
            {hasToken && (
              <Button
                variant="ghost"
                className="h-10 px-3.5 pointer-coarse:h-11"
                disabled={isPending}
                onClick={revoke}
              >
                Revogar
              </Button>
            )}
          </div>
        )}

        {command ? (
          <>
            <p className="font-medium">
              Copie agora: este token não será mostrado de novo. Rode no terminal:
            </p>
            <pre className="overflow-x-auto whitespace-pre-wrap break-all rounded-lg bg-muted p-3 text-xs">
              {command}
            </pre>
            <Button
              variant="outline"
              className="h-10 self-start px-3.5 pointer-coarse:h-11"
              onClick={() => navigator.clipboard.writeText(command).then(() => toast.success("Copiado!"))}
            >
              Copiar comando
            </Button>
          </>
        ) : (
          hasToken && (
            <p>
              Token ativo.{" "}
              <span className="text-muted-foreground">
                {lastUsedAt ? `Último uso: ${formatDate(lastUsedAt)}.` : "Ainda não foi usado."}
              </span>
            </p>
          )
        )}
      </CardContent>
    </Card>
  );
}

// O token antigo para de funcionar na hora: melhor confirmar.
// (window.confirm é simples e suficiente aqui.)
function confirmReplace(): boolean {
  return window.confirm("Gerar um novo token desativa o atual. Continuar?");
}
