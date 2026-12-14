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
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Candidaturas</h1>
          <p className="text-muted-foreground">
            Arraste os cards entre as colunas (ou use o seletor de status em cada
            card).
          </p>
        </div>
        <Suspense
          fallback={
            <p className="text-muted-foreground">Carregando candidaturas…</p>
          }
        >
          <Board />
        </Suspense>
      </div>
    </AppShell>
  );
}

async function Board() {
  const user = await requireUser();
  const items = await getMyApplications(user.id);

  if (items.length === 0) {
    return (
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
    );
  }

  return <Kanban initialItems={items} />;
}
