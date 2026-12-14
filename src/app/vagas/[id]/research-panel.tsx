"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PASTED_MAX_CHARS, PASTED_MIN_CHARS } from "@/lib/research/schema";
import {
  researchFromJob,
  researchWithPastedText,
  researchWithWeb,
  type ResearchActionResult,
  type ResearchView,
} from "./research-actions";

type Props = {
  jobId: string;
  company: string;
  research: ResearchView | null;
  canGenerate: boolean; // false no modo demo: a IA fica desativada
};

// Card "Pesquisa da vaga" (§12.3 e §12.6): três jeitos de pesquisar e o resultado.
export function ResearchPanel(props: Props) {
  const { jobId } = props;
  const [research, setResearch] = useState(props.research);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [showPaste, setShowPaste] = useState(false);
  const [pasted, setPasted] = useState("");
  const [isRunning, startRunning] = useTransition();

  function handle(result: ResearchActionResult, message: string) {
    if (!result.ok) return void toast.error(result.error);
    setResearch(result.research);
    setShowPaste(false);
    setPasted("");
    toast.success(message);
  }

  function runWeb() {
    setConfirmOpen(false);
    startRunning(async () => handle(await researchWithWeb(jobId), "Pesquisa na web concluída!"));
  }

  // §12.6, RN-A8: mesmo modo da pesquisa automática, sem aviso de custo.
  function runFromJob() {
    startRunning(async () => handle(await researchFromJob(jobId), "Pesquisa gerada a partir da vaga!"));
  }

  function runPasted(event: React.FormEvent) {
    event.preventDefault();
    startRunning(async () =>
      handle(await researchWithPastedText(jobId, pasted), "Dados da empresa analisados!"),
    );
  }

  const pastedLength = pasted.trim().length;

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Pesquisa da vaga</CardTitle>
        {props.canGenerate && (
          <div className="flex flex-wrap gap-2">
            {/* Só sem pesquisa: vagas antigas, limite atingido ou falha da automática. */}
            {!research && (
              <Button variant="secondary" disabled={isRunning} onClick={runFromJob}>
                Gerar a partir da vaga
              </Button>
            )}
            {/* RN-P8: a busca web é paga, então pede confirmação antes. */}
            <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <DialogTrigger render={<Button disabled={isRunning} />}>
                Pesquisar na web
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Pesquisar {props.company} na web?</DialogTitle>
                  <DialogDescription>
                    A IA faz até 5 buscas na web sobre a empresa. Isso usa a busca paga da API
                    (US$10 a cada 1.000 buscas, mais o texto lido): cerca de US$0,10 a US$0,20 por
                    pesquisa. Leva até 2 minutos.
                  </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                  <Button variant="ghost" onClick={() => setConfirmOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={runWeb}>Pesquisar</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              disabled={isRunning}
              onClick={() => setShowPaste((open) => !open)}
            >
              Colar dados da empresa
            </Button>
          </div>
        )}
      </CardHeader>

      <CardContent className="flex flex-col gap-4 text-sm">
        {isRunning && <p className="text-muted-foreground">Pesquisando… (até 2 min)</p>}

        {showPaste && (
          <form onSubmit={runPasted} className="flex flex-col gap-2">
            <Label htmlFor="company-text">Sobre a empresa</Label>
            <Textarea
              id="company-text"
              rows={8}
              className="max-h-80"
              placeholder="Cole o “sobre” do site, a página de engenharia, um post do blog…"
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              {pastedLength} caracteres (de {PASTED_MIN_CHARS} a{" "}
              {PASTED_MAX_CHARS.toLocaleString("pt-BR")})
            </p>
            <Button
              type="submit"
              className="self-start"
              disabled={isRunning || pastedLength < PASTED_MIN_CHARS || pastedLength > PASTED_MAX_CHARS}
            >
              Analisar
            </Button>
          </form>
        )}

        {research ? (
          <ResearchResultView research={research} />
        ) : (
          !showPaste && (
            <p className="text-muted-foreground">
              {props.canGenerate
                ? "Descubra o que a empresa faz, a stack dela e o que você faria na vaga, e ganhe uma ideia de projeto para chamar a atenção do recrutador."
                : "No modo demo a pesquisa da vaga está desativada."}
            </p>
          )
        )}
      </CardContent>
    </Card>
  );
}

const MODE_LABELS: Record<ResearchView["mode"], string> = {
  web: "Pesquisado na web",
  colado: "A partir do texto colado",
  vaga: "Gerado a partir da descrição da vaga",
};

function ResearchResultView({ research }: { research: ResearchView }) {
  const { empresa, vaga, dica_projeto: dica } = research.result;
  const date = new Date(research.updatedAt).toLocaleDateString("pt-BR");

  return (
    <>
      <p className="text-xs text-muted-foreground">
        {MODE_LABELS[research.mode]} em {date}
      </p>
      {research.mode === "vaga" && (
        <p className="text-xs text-muted-foreground">
          Quer mais detalhes? Pesquise na web ou cole dados da empresa.
        </p>
      )}

      <section className="flex flex-col gap-1">
        <h3 className="font-medium">A empresa</h3>
        <p>{empresa.o_que_faz}</p>
        <p>
          <span className="text-muted-foreground">Problema que resolve: </span>
          {empresa.problema_que_resolve}
        </p>
        {empresa.stack_principal.length > 0 && (
          <p>
            <span className="text-muted-foreground">Stack principal: </span>
            {empresa.stack_principal.join(", ")}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-1">
        <h3 className="font-medium">A vaga</h3>
        <p>
          <span className="text-muted-foreground">Stack: </span>
          {vaga.stack_da_vaga.join(", ")}
        </p>
        <ul className="list-disc space-y-1 pl-5">
          {vaga.responsabilidades.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-2 rounded-lg border p-3">
        <h3 className="font-medium">Dica de projeto: {dica.titulo}</h3>
        <p>{dica.descricao}</p>
        <p>
          <span className="text-muted-foreground">Por que chama atenção: </span>
          {dica.por_que_chama_atencao}
        </p>
        <div>
          <p className="text-muted-foreground">Escopo mínimo:</p>
          <ol className="list-decimal space-y-1 pl-5">
            {dica.escopo_mvp.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ol>
        </div>
        <p>
          <span className="text-muted-foreground">Skills que você mostra: </span>
          {dica.skills_demonstradas.join(", ")}
        </p>
      </section>

      {/* RN-P1: a busca web sempre mostra as fontes. As URLs já vêm filtradas (só https). */}
      {research.sources.length > 0 && (
        <section className="flex flex-col gap-1">
          <h3 className="font-medium">Fontes</h3>
          <ul className="list-disc space-y-1 pl-5">
            {research.sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-2"
                >
                  {source.title}
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
