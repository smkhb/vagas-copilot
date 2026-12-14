"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { Archive } from "lucide-react";
import { ScoreBadge } from "@/components/score-badge";
import { StatCard } from "@/components/stat-card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  applicationStats,
  BOARD_STATUSES,
  STATUSES,
  STATUS_LABEL,
  groupByStatus,
  nextAppliedAt,
  type ApplicationStatus,
  type BoardStatus,
} from "@/lib/applications/status";
import { updateStatus } from "./actions";

export type KanbanItem = {
  id: string;
  jobId: string;
  title: string;
  company: string;
  score: number | null;
  status: ApplicationStatus;
  appliedAt: Date | null;
};

// pointer-coarse = tela de toque: ali o select cresce para 44 px (alvo de toque mínimo).
const selectClass =
  "h-8 w-full pointer-coarse:h-11 rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

// Bolinha de cor de cada coluna (só decoração: o nome da coluna está escrito).
// Classes inteiras, para o Tailwind encontrar.
const DOT_CLASS: Record<BoardStatus, string> = {
  salva: "bg-muted-foreground",
  aplicada: "bg-primary",
  entrevista: "bg-score-high",
  oferta: "bg-score-mid",
  rejeitada: "bg-muted-foreground/50",
};

// Kanban com o drag-and-drop NATIVO do HTML (sem biblioteca):
// - o card tem draggable e, ao começar o arrasto, guarda o jobId no dataTransfer;
// - a coluna cancela o onDragOver (isso "libera" soltar ali) e lê o jobId no onDrop.
// O drag nativo não funciona no celular nem por teclado, então cada card
// também tem um <select> de status.
export function Kanban({
  initialItems,
  title,
}: {
  initialItems: KanbanItem[];
  title: React.ReactNode;
}) {
  const [items, setItems] = useState(initialItems);
  const [overColumn, setOverColumn] = useState<ApplicationStatus | null>(null);
  const [, startTransition] = useTransition();

  // "Atualização otimista": muda a tela na hora e só depois avisa o servidor.
  // Se o servidor falhar, volta para como estava e mostra o erro.
  function move(jobId: string, status: ApplicationStatus) {
    const previous = items;
    const item = items.find((i) => i.jobId === jobId);
    if (!item || item.status === status) return;

    setItems(
      items.map((i) =>
        i.jobId === jobId
          ? { ...i, status, appliedAt: nextAppliedAt(i.appliedAt, status) }
          : i,
      ),
    );

    startTransition(async () => {
      const result = await updateStatus(jobId, status);
      if (!result.ok) {
        setItems(previous);
        toast.error(result.error);
      }
    });
  }

  // As fechadas (§12.7) não entram em nenhuma coluna: ficam no diálogo "Fechadas".
  const { columns, closed } = groupByStatus(items);
  // Calculado do estado, e não no servidor: ao mover um card, os números mudam juntos.
  const stats = applicationStats(items);

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        {title}
        {/* Sempre na tela, mesmo com 0: se sumisse ao reabrir a última, o diálogo fecharia
            sozinho e o foco do teclado cairia no <body>. */}
        <ClosedDialog closed={closed} onReopen={(jobId) => move(jobId, "salva")} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="No quadro" value={stats.onBoard} />
        <StatCard label="Aplicadas" value={stats.applied} />
        <StatCard label="Com resposta" value={stats.answered} detail={`de ${stats.applied}`} />
        <StatCard label="Nota média" value={stats.averageScore ?? "—"} />
      </div>

      {/* `relative` prende aqui os textos sr-only (que são position: absolute). Sem ele,
          os das colunas fora da tela alargam a página inteira no celular. */}
      <div className="relative -mx-6 overflow-x-auto px-6 pb-2">
        <div className="grid min-w-[60rem] grid-cols-5 gap-3">
          {BOARD_STATUSES.map((status) => (
            <section
              key={status}
              aria-label={STATUS_LABEL[status]}
              onDragOver={(e) => {
                e.preventDefault(); // sem isso o navegador não deixa soltar aqui
                setOverColumn(status);
              }}
              onDragLeave={() => setOverColumn(null)}
              onDrop={(e) => {
                e.preventDefault();
                setOverColumn(null);
                move(e.dataTransfer.getData("text/plain"), status);
              }}
              className={cn(
                "flex min-h-[32rem] flex-col gap-2 rounded-xl border bg-card/50 p-2 transition-colors",
                overColumn === status && "border-ring bg-muted",
              )}
            >
              <h2 className="flex items-center gap-2 px-1.5 py-1 text-sm font-semibold">
                <span aria-hidden className={cn("size-2 rounded-full", DOT_CLASS[status])} />
                {STATUS_LABEL[status]}
                <span className="ml-auto rounded-full bg-muted px-2 text-xs font-normal text-muted-foreground tabular-nums">
                  {columns[status].length}
                </span>
              </h2>

              {columns[status].length === 0 && (
                <p className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-input p-4 text-center text-sm text-muted-foreground">
                  Arraste um card para cá
                </p>
              )}

              {columns[status].map((item) => (
                <article
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", item.jobId);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  className="flex cursor-grab flex-col gap-2 rounded-lg border bg-card p-3 text-sm transition-colors hover:border-input active:cursor-grabbing"
                >
                  <div>
                    <Link
                      href={`/vagas/${item.jobId}`}
                      className="rounded-sm leading-snug font-semibold hover:underline focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      {item.title}
                    </Link>
                    <p className="mt-0.5 text-muted-foreground">{item.company}</p>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    {item.score !== null ? (
                      <ScoreBadge score={item.score} size="pill" />
                    ) : (
                      <span>Sem nota</span>
                    )}
                    {/* A data fica mesmo se o card voltar para "Salva" (nextAppliedAt), mas ali
                        pareceria a data em que foi salva: só aparece fora de "Salva". */}
                    {item.appliedAt && item.status !== "salva" && (
                      <span className="tabular-nums">
                        <span className="sr-only">Aplicada em </span>
                        {formatShortDate(item.appliedAt)}
                      </span>
                    )}
                  </div>
                  <label className="sr-only" htmlFor={`status-${item.id}`}>
                    Status de {item.title}
                  </label>
                  {/* <select> nativo: funciona no celular e no teclado, onde o arrasto não funciona. */}
                  <select
                    id={`status-${item.id}`}
                    value={item.status}
                    onChange={(e) => move(item.jobId, e.target.value as ApplicationStatus)}
                    className={selectClass}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </article>
              ))}
            </section>
          ))}
        </div>
      </div>
    </>
  );
}

// Lista das fechadas num diálogo, aberto pelo botão do cabeçalho.
function ClosedDialog({
  closed,
  onReopen,
}: {
  closed: KanbanItem[];
  onReopen: (jobId: string) => void;
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" />}>
        <Archive aria-hidden />
        Fechadas ({closed.length})
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Vagas fechadas</DialogTitle>
          <DialogDescription>
            Não aparecem em /vagas nem nas colunas. Reabrir volta para &quot;Salva&quot;.
          </DialogDescription>
        </DialogHeader>
        {closed.length === 0 && (
          <p className="py-2 text-muted-foreground">Nenhuma vaga fechada.</p>
        )}
        <ul aria-label="Fechadas" className="flex max-h-[60vh] flex-col divide-y overflow-y-auto">
          {closed.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-3 py-2">
              <div>
                <Link href={`/vagas/${item.jobId}`} className="font-medium hover:underline">
                  {item.title}
                </Link>
                <p className="text-xs text-muted-foreground">{item.company}</p>
              </div>
              <Button size="sm" variant="outline" onClick={() => onReopen(item.jobId)}>
                Reabrir
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

// Fuso fixo: o card é renderizado no servidor (UTC) e de novo no navegador.
// Sem isso, perto da meia-noite os dois mostrariam dias diferentes.
function formatShortDate(date: Date): string {
  return date.toLocaleDateString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "2-digit",
  });
}
