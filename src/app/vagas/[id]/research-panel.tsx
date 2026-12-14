"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Lightbulb } from "lucide-react";
import { SectionLabel } from "@/components/section-label";
import { SkillChip } from "@/components/skill-chip";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
    <div className="flex flex-col gap-4 text-sm">
      {/* Barra do topo: de onde veio a pesquisa e os jeitos de refazer. */}
      <Card size="sm">
        <CardContent className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground">
            {research
              ? `${MODE_LABELS[research.mode]} · ${new Date(research.updatedAt).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}`
              : "Ainda sem pesquisa para esta vaga."}
          </p>
          {props.canGenerate && (
            <div className="flex flex-wrap gap-2">
              {/* Só sem pesquisa: vagas antigas, limite atingido ou falha da automática. */}
              {!research && (
                <Button size="lg" disabled={isRunning} onClick={runFromJob}>
                  Gerar a partir da vaga
                </Button>
              )}
              <Button
                size="lg"
                variant="outline"
                disabled={isRunning}
                aria-expanded={showPaste}
                onClick={() => setShowPaste((open) => !open)}
              >
                Colar dados da empresa
              </Button>
              {/* RN-P8: a busca web é paga, então pede confirmação antes. */}
              <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
                <DialogTrigger
                  render={
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-transparent bg-primary-soft text-primary-soft-foreground hover:bg-primary-soft/80 dark:border-transparent dark:bg-primary-soft dark:hover:bg-primary-soft/80"
                      disabled={isRunning}
                    />
                  }
                >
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
            </div>
          )}
        </CardContent>
      </Card>

      {isRunning && (
        <p role="status" className="text-muted-foreground">
          Pesquisando… (até 2 min)
        </p>
      )}

      {showPaste && (
        <Card>
          <CardContent>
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
                size="lg"
                className="self-start"
                disabled={isRunning || pastedLength < PASTED_MIN_CHARS || pastedLength > PASTED_MAX_CHARS}
              >
                Analisar
              </Button>
            </form>
          </CardContent>
        </Card>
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
    </div>
  );
}

const MODE_LABELS: Record<ResearchView["mode"], string> = {
  web: "Pesquisado na web",
  colado: "A partir do texto colado",
  vaga: "Gerado a partir da descrição da vaga",
};

function ResearchResultView({ research }: { research: ResearchView }) {
  const { empresa, vaga, dica_projeto: dica } = research.result;

  return (
    <>
      {research.mode === "vaga" && (
        <p className="text-xs text-muted-foreground">
          Quer mais detalhes? Pesquise na web ou cole dados da empresa.
        </p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="flex flex-col gap-3">
            <SectionLabel as="h2">A empresa</SectionLabel>
            <p className="leading-relaxed">{empresa.o_que_faz}</p>
            <p className="leading-relaxed text-muted-foreground">
              Resolve: {empresa.problema_que_resolve}
            </p>
            {empresa.stack_principal.length > 0 && <ChipList items={empresa.stack_principal} />}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex flex-col gap-3">
            <SectionLabel as="h2">No dia a dia</SectionLabel>
            <ul className="flex list-disc flex-col gap-1.5 pl-5 leading-relaxed marker:text-muted-foreground">
              {vaga.responsabilidades.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            {vaga.stack_da_vaga.length > 0 && <ChipList items={vaga.stack_da_vaga} />}
          </CardContent>
        </Card>
      </div>

      <Card className="bg-primary-soft/40 ring-primary/30">
        <CardContent className="flex flex-col gap-3">
          <SectionLabel as="h2" className="flex items-center gap-2 text-primary-soft-foreground">
            <Lightbulb aria-hidden className="size-4" />
            Projeto para chamar atenção
          </SectionLabel>
          <p className="font-heading text-lg font-semibold">{dica.titulo}</p>
          <p className="leading-relaxed">{dica.descricao}</p>
          <p className="leading-relaxed text-muted-foreground">
            Por que chama atenção: {dica.por_que_chama_atencao}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground">Escopo mínimo</p>
              <ol className="flex list-decimal flex-col gap-1 pl-5">
                {dica.escopo_mvp.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ol>
            </div>
            <div className="flex flex-col gap-2">
              <p className="text-muted-foreground">Skills demonstradas</p>
              <ChipList items={dica.skills_demonstradas} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* RN-P1: a busca web sempre mostra as fontes. As URLs já vêm filtradas (só https). */}
      {research.sources.length > 0 && (
        <Card>
          <CardContent className="flex flex-col gap-2">
            <SectionLabel as="h2">Fontes</SectionLabel>
            <ul className="flex list-disc flex-col gap-1 pl-5">
              {research.sources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 hover:text-primary"
                  >
                    {source.title}
                  </a>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  );
}

function ChipList({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item) => (
        <li key={item}>
          <SkillChip skill={item} />
        </li>
      ))}
    </ul>
  );
}
