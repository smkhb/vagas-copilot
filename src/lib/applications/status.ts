import { z } from "zod";

// Status de uma candidatura, na ordem das colunas do kanban.
// Fica aqui (e não no schema) porque o kanban roda no navegador e não deve
// carregar o Drizzle; o schema importa esta lista para criar o enum no banco.
export const STATUSES = ["salva", "aplicada", "entrevista", "oferta", "rejeitada"] as const;

export type ApplicationStatus = (typeof STATUSES)[number];

export const statusSchema = z.enum(STATUSES);

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  salva: "Salva",
  aplicada: "Aplicada",
  entrevista: "Entrevista",
  oferta: "Oferta",
  rejeitada: "Rejeitada",
};

// Ao mudar de status, quando gravar applied_at?
// Na primeira vez que a candidatura sai de "salva" (aplicada, entrevista...),
// marcamos "agora". Depois disso a data nunca muda, mesmo movendo o card de novo.
// Voltar para "salva" não apaga a data: ela registra que um dia você aplicou.
export function nextAppliedAt(
  current: Date | null,
  newStatus: ApplicationStatus,
  now: Date = new Date(),
): Date | null {
  if (current) return current;
  return newStatus === "salva" ? null : now;
}

// Separa as candidaturas por status, uma lista por coluna, mantendo a ordem recebida.
export function groupByStatus<T extends { status: ApplicationStatus }>(
  items: T[],
): Record<ApplicationStatus, T[]> {
  const groups = Object.fromEntries(STATUSES.map((s) => [s, [] as T[]])) as Record<
    ApplicationStatus,
    T[]
  >;
  for (const item of items) groups[item.status].push(item);
  return groups;
}
