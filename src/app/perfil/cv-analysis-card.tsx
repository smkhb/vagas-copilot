"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CvAnalysis } from "@/lib/insights/cv-analysis";
import { analyzeMyCv } from "./actions";

const SECTIONS = [
  { key: "experiencia", label: "Experiência" },
  { key: "tecnologias", label: "Tecnologias" },
  { key: "resultados", label: "Resultados" },
] as const;

// Card da análise do CV. A análise só roda quando o usuário clica no botão.
// canAnalyze = false no modo demo: mostra a análise pronta, sem o botão.
export function CvAnalysisCard({
  initial,
  canAnalyze,
}: {
  initial: CvAnalysis | null;
  canAnalyze: boolean;
}) {
  const [analysis, setAnalysis] = useState(initial);
  const [isPending, startTransition] = useTransition();

  function analyze() {
    startTransition(async () => {
      const result = await analyzeMyCv();
      if (!result.ok) return void toast.error(result.error);
      setAnalysis(result.analysis);
      toast.success("CV analisado!");
    });
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Análise do CV</CardTitle>
        {canAnalyze && (
          <Button variant={analysis ? "outline" : "default"} disabled={isPending} onClick={analyze}>
            {isPending ? "Analisando… (até 1 min)" : analysis ? "Analisar de novo" : "Analisar CV"}
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-5 text-sm">
        {!analysis ? (
          <p className="text-muted-foreground">
            A IA dá uma nota de 0 a 100 para o seu CV, explica cada parte e sugere 3 trechos para
            reescrever.
          </p>
        ) : (
          <>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-semibold tabular-nums">{analysis.score}</span>
              <span className="text-muted-foreground">/100 (média das 3 partes)</span>
            </div>

            <dl className="grid gap-3 sm:grid-cols-3">
              {SECTIONS.map(({ key, label }) => (
                <div key={key} className="rounded-lg border p-3">
                  <dt className="flex justify-between font-medium">
                    {label}
                    <span className="tabular-nums">{analysis[key].nota}</span>
                  </dt>
                  <dd className="mt-1 text-muted-foreground">{analysis[key].comentario}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-3">
              <p className="font-medium">Dicas de reescrita</p>
              {analysis.dicas.map((dica, i) => (
                <div key={i} className="flex flex-col gap-1 rounded-lg border p-3">
                  <p>
                    <span className="text-muted-foreground">Antes: </span>
                    <span className="line-through decoration-muted-foreground/50">{dica.antes}</span>
                  </p>
                  <p>
                    <span className="text-muted-foreground">Depois: </span>
                    {dica.depois}
                  </p>
                  <p className="text-xs text-muted-foreground">{dica.motivo}</p>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
