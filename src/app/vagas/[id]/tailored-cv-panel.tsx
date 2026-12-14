"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MAX_PROJECT_NOTE_CHARS } from "@/lib/cv/limits";
import { generateTailoredCvAction, saveTailoredCvAction } from "./cv-actions";

type Props = {
  jobId: string;
  tailoredCv: string | null;
  projectUrl: string | null;
  canGenerate: boolean; // false no modo demo
  onApplicationCreated: () => void; // gerar/salvar cria a candidatura "Salva" (RN-C6)
};

// Card "CV para esta vaga" (§12.4): link e nota do projeto, gerar, editar, copiar e salvar.
export function TailoredCvPanel(props: Props) {
  const { jobId } = props;
  const [projectUrl, setProjectUrl] = useState(props.projectUrl ?? "");
  const [projectNote, setProjectNote] = useState("");
  const [cv, setCv] = useState(props.tailoredCv ?? "");
  // Aviso da RN-C4. Só existe logo depois de gerar: o README não fica salvo para refazer a checagem.
  const [inventedSkills, setInventedSkills] = useState<string[]>([]);
  const [isGenerating, startGenerating] = useTransition();
  const [isSaving, startSaving] = useTransition();

  function generate() {
    startGenerating(async () => {
      const result = await generateTailoredCvAction({ jobId, projectUrl, projectNote });
      if (!result.ok) return void toast.error(result.error);
      setCv(result.cv);
      setInventedSkills(result.inventedSkills);
      props.onApplicationCreated();
      toast.success("CV gerado! Revise antes de enviar.");
    });
  }

  function save() {
    startSaving(async () => {
      const result = await saveTailoredCvAction({ jobId, cv });
      if (!result.ok) return void toast.error(result.error);
      props.onApplicationCreated();
      toast.success("CV salvo");
    });
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(cv);
      toast.success("CV copiado");
    } catch {
      toast.error("Não consegui copiar. Selecione o texto e copie à mão.");
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>CV para esta vaga</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {props.canGenerate ? (
          <>
            <p className="text-sm text-muted-foreground">
              A IA reorganiza o seu CV para esta vaga e inclui o projeto, usando só o que está no
              seu CV, no perfil, no README e na nota. Ela não inventa nada, mas confira o
              resultado antes de enviar.
            </p>
            <div className="flex flex-col gap-2">
              <Label htmlFor="projectUrl">Link do projeto (opcional)</Label>
              <Input
                id="projectUrl"
                type="url"
                value={projectUrl}
                onChange={(e) => setProjectUrl(e.target.value)}
                placeholder="https://github.com/voce/projeto"
              />
              <p className="text-xs text-muted-foreground">
                Se for do GitHub (repositório público), o README é lido. Outros links não são
                abertos: entram só como link.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="projectNote">Nota sobre o projeto (opcional)</Label>
              <Textarea
                id="projectNote"
                value={projectNote}
                maxLength={MAX_PROJECT_NOTE_CHARS}
                onChange={(e) => setProjectNote(e.target.value)}
                placeholder="Ex.: API em Node.js com Docker, fiz em 2 semanas para esta vaga."
              />
              <p className="text-xs text-muted-foreground">
                {projectNote.length}/{MAX_PROJECT_NOTE_CHARS}
              </p>
            </div>
            <Button
              size="lg"
              className="self-start"
              variant={cv ? "outline" : "default"}
              disabled={isGenerating}
              onClick={generate}
            >
              {isGenerating ? "Gerando… (até 1 min)" : cv ? "Gerar de novo" : "Gerar CV para esta vaga"}
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            No modo demo a geração de CV está desativada.
          </p>
        )}

        {inventedSkills.length > 0 && (
          <p
            role="alert"
            className="rounded-lg border border-score-mid/50 bg-score-mid-bg p-3 text-sm text-score-mid"
          >
            Confira: {inventedSkills.join(", ")}{" "}
            {inventedSkills.length === 1 ? "não aparece" : "não aparecem"} no seu CV nem no
            projeto. Apague do texto se você não tem essa experiência.
          </p>
        )}

        {cv && (
          <>
            <Label htmlFor="tailoredCv" className="sr-only">
              CV gerado
            </Label>
            <Textarea
              id="tailoredCv"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
              className="min-h-96 font-mono text-xs"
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
        )}
      </CardContent>
    </Card>
  );
}
