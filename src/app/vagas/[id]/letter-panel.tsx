"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { generateLetter, saveTexts } from "@/app/candidaturas/actions";
import { SectionLabel } from "@/components/section-label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Props = {
  jobId: string;
  fitSummary: string[] | null;
  coverLetter: string | null;
  canGenerate: boolean; // false no modo demo: a IA fica desativada
  onLetterReady: () => void; // marca a aba "Carta" como pronta
  onApplicationCreated: () => void; // gerar/salvar a carta salva a vaga
};

// Aba "Carta": gerar, editar, copiar e salvar a carta de apresentação.
export function LetterPanel(props: Props) {
  const { jobId } = props;
  const [summary, setSummary] = useState(props.fitSummary);
  const [letter, setLetter] = useState(props.coverLetter ?? "");
  const [isGenerating, startGenerating] = useTransition();
  const [isSaving, startSaving] = useTransition();

  function generate() {
    startGenerating(async () => {
      const result = await generateLetter(jobId);
      if (!result.ok) return void toast.error(result.error);
      setSummary(result.letter.resumo);
      setLetter(result.letter.carta);
      props.onLetterReady();
      props.onApplicationCreated();
      toast.success("Carta gerada!");
    });
  }

  function save() {
    startSaving(async () => {
      const result = await saveTexts({ jobId, coverLetter: letter });
      if (!result.ok) return void toast.error(result.error);
      props.onApplicationCreated();
      toast.success("Carta salva");
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(letter);
      toast.success("Carta copiada");
    } catch {
      toast.error("Não consegui copiar. Selecione o texto e copie à mão.");
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Carta de apresentação</CardTitle>
        {props.canGenerate && (
          <Button
            size="lg"
            variant={letter ? "outline" : "default"}
            disabled={isGenerating}
            onClick={generate}
          >
            {isGenerating ? "Gerando… (até 1 min)" : letter ? "Gerar de novo" : "Gerar carta"}
          </Button>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {summary && (
          <div className="flex flex-col gap-2">
            <SectionLabel as="h2">Por que você encaixa</SectionLabel>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm marker:text-muted-foreground">
              {summary.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        )}

        {letter ? (
          <>
            <Label htmlFor="coverLetter" className="sr-only">
              Carta
            </Label>
            <Textarea
              id="coverLetter"
              value={letter}
              onChange={(e) => setLetter(e.target.value)}
              className="min-h-72 leading-relaxed"
            />
            <div className="flex flex-wrap gap-2">
              <Button size="lg" variant="secondary" onClick={copy}>
                Copiar
              </Button>
              {props.canGenerate && (
                <Button size="lg" variant="outline" disabled={isSaving} onClick={save}>
                  Salvar edição
                </Button>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            {props.canGenerate
              ? "A IA escreve uma carta curta usando só o que está no seu CV. Você revisa, edita e cola no formulário da vaga."
              : "No modo demo a geração de carta está desativada. Veja as vagas em “Candidaturas”: algumas já têm carta pronta."}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
