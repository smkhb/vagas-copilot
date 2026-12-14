"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { nextAppliedAt, type ApplicationStatus } from "@/lib/applications/status";
import { ApplicationSidebar } from "./application-sidebar";
import { LetterPanel } from "./letter-panel";
import { TailoredCvPanel } from "./tailored-cv-panel";

type Props = {
  jobId: string;
  status: ApplicationStatus | null; // null = ainda não salva
  appliedAt: string | null; // ISO
  fitSummary: string[] | null;
  coverLetter: string | null;
  notes: string | null;
  tailoredCv: string | null;
  projectUrl: string | null;
  canGenerate: boolean; // false no modo demo
  // Partes que vêm prontas do servidor: este componente só decide onde ficam.
  research: React.ReactNode;
  description: React.ReactNode;
  scoreCard: React.ReactNode;
};

// Sublinhado da aba ativa em `bottom-0` (com `!`, para ganhar da regra do shadcn): o padrão,
// -5px, fica fora da lista e é cortado pelo overflow que deixa as abas rolarem no celular.
const triggerClass =
  "h-11 flex-none px-3 after:bottom-0! after:bg-primary data-active:text-foreground";

// Área do detalhe da vaga: abas na coluna principal e candidatura na lateral.
// O status mora aqui porque a carta, o CV e as notas (nas abas) também criam
// a candidatura "Salva", e o card de status (na lateral) precisa saber disso.
export function JobWorkspace(props: Props) {
  const [status, setStatus] = useState(props.status);
  const [appliedAt, setAppliedAt] = useState(props.appliedAt);
  const [hasLetter, setHasLetter] = useState(Boolean(props.coverLetter));

  // Gerar/salvar carta, CV ou notas cria a candidatura "Salva" se ainda não existe.
  function markSaved() {
    setStatus((current) => current ?? "salva");
  }

  // Mesma regra do servidor (`nextAppliedAt`) para a data aparecer sem recarregar.
  function handleStatusSaved(newStatus: ApplicationStatus) {
    setStatus(newStatus);
    setAppliedAt((current) =>
      nextAppliedAt(current ? new Date(current) : null, newStatus)?.toISOString() ?? null,
    );
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <Tabs defaultValue="pesquisa" className="min-w-0 gap-4">
        <TabsList
          variant="line"
          className="h-auto! w-full justify-start overflow-x-auto border-b border-border"
        >
          <TabsTrigger value="pesquisa" className={triggerClass}>
            Pesquisa da vaga
          </TabsTrigger>
          <TabsTrigger value="carta" className={triggerClass}>
            Carta
            {hasLetter && (
              <span className="inline-flex items-center gap-1 text-xs text-score-high">
                <span aria-hidden className="size-1.5 rounded-full bg-score-high" />
                pronta
              </span>
            )}
          </TabsTrigger>
          <TabsTrigger value="cv" className={triggerClass}>
            CV para a vaga
          </TabsTrigger>
          <TabsTrigger value="descricao" className={triggerClass}>
            Descrição
          </TabsTrigger>
        </TabsList>

        {/* keepMounted: trocar de aba não apaga uma carta ou um CV editado e ainda não salvo. */}
        <TabsContent value="pesquisa" keepMounted>
          {props.research}
        </TabsContent>
        <TabsContent value="carta" keepMounted>
          <LetterPanel
            jobId={props.jobId}
            fitSummary={props.fitSummary}
            coverLetter={props.coverLetter}
            canGenerate={props.canGenerate}
            onLetterReady={() => setHasLetter(true)}
            onApplicationCreated={markSaved}
          />
        </TabsContent>
        <TabsContent value="cv" keepMounted>
          <TailoredCvPanel
            jobId={props.jobId}
            tailoredCv={props.tailoredCv}
            projectUrl={props.projectUrl}
            canGenerate={props.canGenerate}
            onApplicationCreated={markSaved}
          />
        </TabsContent>
        <TabsContent value="descricao" keepMounted>
          {props.description}
        </TabsContent>
      </Tabs>

      <aside aria-label="Nota e candidatura" className="flex flex-col gap-4">
        {props.scoreCard}
        <ApplicationSidebar
          jobId={props.jobId}
          status={status}
          appliedAt={appliedAt}
          notes={props.notes}
          onStatusSaved={handleStatusSaved}
          onApplicationCreated={markSaved}
        />
      </aside>
    </div>
  );
}
