"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { PercentBar } from "@/components/percent-bar";
import { SectionLabel } from "@/components/section-label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { CvAnalysis } from "@/lib/insights/cv-analysis";
import { scoreTone, type ScoreTone } from "@/lib/matching/score-tone";
import { cn } from "@/lib/utils";
import { analyzeMyCv } from "./actions";

const SECTIONS = [
  { key: "experiencia", label: "Experiência" },
  { key: "tecnologias", label: "Tecnologias" },
  { key: "resultados", label: "Resultados" },
] as const;

// Classes escritas por inteiro para o Tailwind encontrar (ver ScoreBadge).
const TEXT_CLASS: Record<ScoreTone, string> = {
  high: "text-score-high",
  mid: "text-score-mid",
  low: "text-score-low",
};
const BAR_CLASS: Record<ScoreTone, string> = {
  high: "bg-score-high",
  mid: "bg-score-mid",
  low: "bg-score-low",
};

// Card da análise do CV. A análise só roda quando o usuário clica no botão.
// canAnalyze = false no modo demo: mostra a análise pronta, sem o botão.
// children: o texto do CV recolhido, renderizado no servidor (fica no fim do card).
export function CvAnalysisCard({
  initial,
  canAnalyze,
  children,
}: {
  initial: CvAnalysis | null;
  canAnalyze: boolean;
  children?: React.ReactNode;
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
    <Card className="[--card-spacing:--spacing(5)]">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-lg font-semibold">Análise do CV</h2>
        {canAnalyze && (
          <Button
            variant={analysis ? "outline" : "default"}
            className="h-10 px-3.5 pointer-coarse:h-11"
            disabled={isPending}
            onClick={analyze}
          >
            {isPending ? "Analisando… (até 1 min)" : analysis ? "Analisar de novo" : "Analisar CV"}
          </Button>
        )}
      </CardHeader>
      {/* @container: as colunas internas dependem da largura do card, não da tela
          (em 1024 px o card é estreito porque divide a tela com a coluna da esquerda). */}
      <CardContent className="@container flex flex-col gap-6">
        {!analysis ? (
          <p className="text-muted-foreground">
            A IA dá uma nota de 0 a 100 para o seu CV, explica cada parte e sugere 3 trechos para
            reescrever.
          </p>
        ) : (
          <>
            <div className="grid gap-3 @sm:grid-cols-2 @2xl:grid-cols-4">
              {/* Nota geral: cor + número (o número é o que vale). */}
              <div
                role="img"
                aria-label={`Nota do CV: ${analysis.score} de 100, média das 3 partes`}
                className="flex flex-col justify-center rounded-lg bg-muted p-4"
              >
                <span
                  className={cn(
                    "font-heading text-5xl leading-none font-semibold tabular-nums",
                    TEXT_CLASS[scoreTone(analysis.score)],
                  )}
                >
                  {analysis.score}
                </span>
                <span className="mt-2 text-muted-foreground">média das 3 partes</span>
              </div>

              {SECTIONS.map(({ key, label }) => {
                const { nota, comentario } = analysis[key];
                return (
                  <div key={key} className="flex flex-col gap-2 rounded-lg border p-4">
                    <p className="flex justify-between font-medium">
                      {label}
                      <span className="tabular-nums">
                        {nota}
                        <span className="sr-only"> de 100</span>
                      </span>
                    </p>
                    <PercentBar percent={nota} className={BAR_CLASS[scoreTone(nota)]} />
                    <p className="text-xs text-muted-foreground">{comentario}</p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-3">
              <SectionLabel as="h3">Dicas de reescrita · {analysis.dicas.length}</SectionLabel>
              {analysis.dicas.map((dica, i) => (
                <div key={i} className="overflow-hidden rounded-lg border">
                  <div className="grid @2xl:grid-cols-2">
                    <div className="flex flex-col gap-1.5 p-4">
                      <SectionLabel as="p">Antes</SectionLabel>
                      <p className="text-muted-foreground line-through decoration-muted-foreground/60">
                        {dica.antes}
                      </p>
                    </div>
                    <div className="flex flex-col gap-1.5 border-t p-4 @2xl:border-t-0 @2xl:border-l">
                      <SectionLabel as="p" className="text-score-high">
                        Depois
                      </SectionLabel>
                      <p>{dica.depois}</p>
                    </div>
                  </div>
                  <p className="border-t px-4 py-2.5 text-xs text-muted-foreground">
                    {dica.motivo}
                  </p>
                </div>
              ))}
            </div>
          </>
        )}

        {children}
      </CardContent>
    </Card>
  );
}
