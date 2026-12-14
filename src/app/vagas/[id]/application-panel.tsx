"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { generateLetter, saveTexts, updateStatus } from "@/app/candidaturas/actions";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { STATUSES, STATUS_LABEL, type ApplicationStatus } from "@/lib/applications/status";
import { TailoredCvPanel } from "./tailored-cv-panel";

type Props = {
  jobId: string;
  status: ApplicationStatus | null; // null = ainda não salva
  fitSummary: string[] | null;
  coverLetter: string | null;
  notes: string | null;
  tailoredCv: string | null; // CV para a vaga (§12.4)
  projectUrl: string | null;
  canGenerate: boolean; // false no modo demo: a IA fica desativada
};

const selectClass =
  "h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

// Painel do detalhe da vaga: status da candidatura, carta (gerar/editar/copiar) e notas.
// Cada botão chama uma server action; useTransition dá o estado "carregando".
export function ApplicationPanel(props: Props) {
  const { jobId } = props;
  const [status, setStatus] = useState(props.status);
  const [summary, setSummary] = useState(props.fitSummary);
  const [letter, setLetter] = useState(props.coverLetter ?? "");
  const [notes, setNotes] = useState(props.notes ?? "");
  const [isGenerating, startGenerating] = useTransition();
  const [isSaving, startSaving] = useTransition();

  function changeStatus(newStatus: ApplicationStatus) {
    startSaving(async () => {
      const result = await updateStatus(jobId, newStatus);
      if (!result.ok) return void toast.error(result.error);
      setStatus(newStatus);
      toast.success(`Status: ${STATUS_LABEL[newStatus]}`);
    });
  }

  function generate() {
    startGenerating(async () => {
      const result = await generateLetter(jobId);
      if (!result.ok) return void toast.error(result.error);
      setSummary(result.letter.resumo);
      setLetter(result.letter.carta);
      // Gerar a carta salva a vaga automaticamente.
      setStatus((current) => current ?? "salva");
      toast.success("Carta gerada!");
    });
  }

  function save(fields: { coverLetter?: string; notes?: string }, message: string) {
    startSaving(async () => {
      const result = await saveTexts({ jobId, ...fields });
      if (!result.ok) return void toast.error(result.error);
      setStatus((current) => current ?? "salva");
      toast.success(message);
    });
  }

  async function copyLetter() {
    try {
      await navigator.clipboard.writeText(letter);
      toast.success("Carta copiada");
    } catch {
      toast.error("Não consegui copiar. Selecione o texto e copie à mão.");
    }
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Candidatura</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          {status === null ? (
            <Button variant="outline" disabled={isSaving} onClick={() => changeStatus("salva")}>
              Salvar vaga
            </Button>
          ) : (
            <label className="flex items-center gap-2 text-sm">
              Status
              <select
                className={selectClass}
                value={status}
                disabled={isSaving}
                onChange={(e) => changeStatus(e.target.value as ApplicationStatus)}
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(status === null || status === "salva") && (
            <Button disabled={isSaving} onClick={() => changeStatus("aplicada")}>
              Marquei como aplicada
            </Button>
          )}
          {status === "fechada" && (
            <p className="w-full text-sm text-muted-foreground">
              Vaga fechada: não aparece em /vagas nem no kanban. Para reabrir, mude o status.
            </p>
          )}
                    {/* §12.7: arquiva a vaga (sai de /vagas e do kanban). Reabrir = mudar o status. */}
          {status !== "fechada" && (
            <Button variant="ghost" disabled={isSaving} onClick={() => changeStatus("fechada")}>
              Vaga fechada
            </Button>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle>Carta de apresentação</CardTitle>
          {props.canGenerate && (
            <Button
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
            <div className="text-sm">
              <p className="mb-1 font-medium">Por que você encaixa</p>
              <ul className="list-disc space-y-1 pl-5">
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
                className="min-h-64"
              />
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={copyLetter}>
                  Copiar
                </Button>
                {props.canGenerate && (
                  <Button
                    variant="outline"
                    disabled={isSaving}
                    onClick={() => save({ coverLetter: letter }, "Carta salva")}
                  >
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

      <TailoredCvPanel
        jobId={jobId}
        tailoredCv={props.tailoredCv}
        projectUrl={props.projectUrl}
        canGenerate={props.canGenerate}
        onApplicationCreated={() => setStatus((current) => current ?? "salva")}
      />

      <Card>
        <CardHeader>
          <CardTitle>
            <Label htmlFor="notes">Notas</Label>
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <Textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex.: recrutadora Ana, entrevista técnica dia 10…"
          />
          <Button
            variant="outline"
            className="self-start"
            disabled={isSaving}
            onClick={() => save({ notes }, "Notas salvas")}
          >
            Salvar notas
          </Button>
        </CardContent>
      </Card>
    </>
  );
}
