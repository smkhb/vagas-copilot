"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import {
  BOARD_STATUSES,
  STATUSES,
  STATUS_LABEL,
  groupByStatus,
  nextAppliedAt,
  type ApplicationStatus,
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

const selectClass =
  "h-7 w-full rounded-md border border-input bg-transparent px-2 text-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50";

// Kanban com o drag-and-drop NATIVO do HTML (sem biblioteca):
// - o card tem draggable e, ao começar o arrasto, guarda o jobId no dataTransfer;
// - a coluna cancela o onDragOver (isso "libera" soltar ali) e lê o jobId no onDrop.
// O drag nativo não funciona no celular nem por teclado, então cada card
// também tem um <select> de status.
export function Kanban({ initialItems }: { initialItems: KanbanItem[] }) {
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

  // As fechadas (§12.7) não entram em nenhuma coluna: ficam na seção "Fechadas".
  const { columns, closed } = groupByStatus(items);

  return (
    <div className="flex flex-col gap-6">
      <div className="-mx-6 overflow-x-auto px-6 pb-2">
        <div className="grid min-w-[56rem] grid-cols-5 gap-3">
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
                "flex min-h-64 flex-col gap-2 rounded-xl border bg-muted/40 p-2 transition-colors",
                overColumn === status && "border-ring bg-muted",
              )}
            >
              <h2 className="flex items-center justify-between px-1 text-sm font-medium">
                {STATUS_LABEL[status]}
                <span className="text-xs text-muted-foreground">
                  {columns[status].length}
                </span>
              </h2>

              {columns[status].map((item) => (
                <article
                  key={item.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", item.jobId);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  className="flex cursor-grab flex-col gap-2 rounded-lg border bg-card p-3 text-sm shadow-xs active:cursor-grabbing"
                >
                  <div>
                    <Link
                      href={`/vagas/${item.jobId}`}
                      className="font-medium leading-snug hover:underline"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      {item.company}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      {item.score !== null ? `Nota ${item.score}` : "Sem nota"}
                    </span>
                    {item.appliedAt && (
                      <span>Aplicada em {formatDate(item.appliedAt)}</span>
                    )}
                  </div>
                  <label className="sr-only" htmlFor={`status-${item.id}`}>
                    Status de {item.title}
                  </label>
                  <select
                    id={`status-${item.id}`}
                    value={item.status}
                    onChange={(e) =>
                      move(item.jobId, e.target.value as ApplicationStatus)
                    }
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

      {closed.length > 0 && (
        // <details> já é recolhível e acessível por teclado, sem JavaScript.
        <details className="rounded-xl border p-3">
          <summary className="cursor-pointer text-sm font-medium">
            Fechadas ({closed.length})
          </summary>
          <p className="mt-1 text-xs text-muted-foreground">
            Vagas arquivadas: não aparecem em /vagas nem nas colunas. Reabrir
            volta para &quot;Salva&quot;.
          </p>
          <ul aria-label="Fechadas" className="mt-3 flex flex-col divide-y">
            {closed.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2 text-sm"
              >
                <div>
                  <Link
                    href={`/vagas/${item.jobId}`}
                    className="font-medium hover:underline"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {item.company}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => move(item.jobId, "salva")}
                >
                  Reabrir
                </Button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

// Fuso fixo: o card é renderizado no servidor (UTC) e de novo no navegador.
// Sem isso, perto da meia-noite os dois mostrariam dias diferentes.
function formatDate(date: Date): string {
  return date.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}
