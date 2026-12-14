import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppShell } from "@/components/app-shell";
import { buttonVariants } from "@/components/ui/button";
import { getMyApplications } from "@/lib/applications/queries";
import { requireUser } from "@/lib/auth";
import { Kanban } from "./kanban";

export const metadata: Metadata = { title: "Candidaturas" };

export default function CandidaturasPage() {
  return (
    <AppShell current="/candidaturas">
      <Suspense
        fallback={
          <>
            <PageTitle />
            <p className="text-muted-foreground">Carregando candidaturas…</p>
          </>
        }
      >
        <Board />
      </Suspense>
    </AppShell>
  );
}

function PageTitle() {
  return (
    <div>
      <h1 className="font-heading text-[28px] font-semibold tracking-tight">Candidaturas</h1>
      <p className="text-muted-foreground">
        Arraste os cards entre as colunas ou mude o status dentro do card.
      </p>
    </div>
  );
}

async function Board() {
  const user = await requireUser();
  const items = await getMyApplications(user.id);

  if (items.length === 0) {
    return (
      <>
        <PageTitle />
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed p-10 text-center">
          <p className="font-medium">Nenhuma candidatura ainda</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Salve vagas na lista ou gere uma carta: elas aparecem aqui para você
            acompanhar.
          </p>
          <Link href="/vagas" className={buttonVariants()}>
            Ver vagas
          </Link>
        </div>
      </>
    );
  }

  // O título vai como prop: o botão "Fechadas (N)" fica ao lado dele, mas
  // depende do estado do kanban (client), então quem monta a linha é o Kanban.
  return <Kanban initialItems={items} title={<PageTitle />} />;
}
