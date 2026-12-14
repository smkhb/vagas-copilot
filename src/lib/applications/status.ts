import { z } from "zod";

// Status de uma candidatura. Os cinco primeiros são as colunas do kanban, nesta ordem;
// "fechada" é o arquivo (§12.7): a vaga sai de /vagas e do kanban, mas continua no banco.
// Fica aqui (e não no schema) porque o kanban roda no navegador e não deve
// carregar o Drizzle; o schema importa esta lista para criar o enum no banco.
export const STATUSES = ["salva", "aplicada", "entrevista", "oferta", "rejeitada", "fechada"] as const;

export type ApplicationStatus = (typeof STATUSES)[number];

export const ARCHIVED_STATUS = "fechada" satisfies ApplicationStatus;

// Colunas do kanban: todos os status menos o arquivo.
export type BoardStatus = Exclude<ApplicationStatus, typeof ARCHIVED_STATUS>;
export const BOARD_STATUSES = STATUSES.filter(
  (s): s is BoardStatus => s !== ARCHIVED_STATUS,
);

export const statusSchema = z.enum(STATUSES);

export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  salva: "Salva",
  aplicada: "Aplicada",
  entrevista: "Entrevista",
  oferta: "Oferta",
  rejeitada: "Rejeitada",
  fechada: "Fechada",
};

// Ao mudar de status, quando gravar applied_at?
// Na primeira vez que a candidatura sai de "salva" (aplicada, entrevista...),
// marcamos "agora". Depois disso a data nunca muda, mesmo movendo o card de novo.
// Voltar para "salva" não apaga a data: ela registra que um dia você aplicou.
// "fechada" também não marca data: fechar uma vaga salva não quer dizer que apliquei (RN-F1).
export function nextAppliedAt(
  current: Date | null,
  newStatus: ApplicationStatus,
  now: Date = new Date(),
): Date | null {
  if (current) return current;
  return newStatus === "salva" || newStatus === ARCHIVED_STATUS ? null : now;
}

// Separa as candidaturas: uma lista por coluna do kanban e, à parte, as fechadas.
// Mantém a ordem recebida.
export function groupByStatus<T extends { status: ApplicationStatus }>(
  items: T[],
): { columns: Record<BoardStatus, T[]>; closed: T[] } {
  const columns = Object.fromEntries(BOARD_STATUSES.map((s) => [s, [] as T[]])) as Record<
    BoardStatus,
    T[]
  >;
  const closed: T[] = [];
  for (const item of items) {
    if (item.status === ARCHIVED_STATUS) closed.push(item);
    else columns[item.status].push(item);
  }
  return { columns, closed };
}

// Status que contam como "teve resposta" da empresa.
const ANSWERED_STATUSES: ApplicationStatus[] = ["entrevista", "oferta", "rejeitada"];

export type ApplicationStats = {
  onBoard: number; // no quadro (sem as fechadas)
  applied: number; // com applied_at
  answered: number; // entrevista, oferta ou rejeitada
  averageScore: number | null; // média arredondada; null se nenhuma tem nota
};

// Os 4 números do topo do kanban. As fechadas ficam fora de todos eles.
// Roda no navegador, em cima do estado do kanban: ao mover um card, os números
// mudam na hora, junto com as colunas.
export function applicationStats(
  items: { status: ApplicationStatus; score: number | null; appliedAt: Date | null }[],
): ApplicationStats {
  const board = items.filter((item) => item.status !== ARCHIVED_STATUS);
  const scores = board.flatMap((item) => (item.score === null ? [] : [item.score]));
  const sum = scores.reduce((total, score) => total + score, 0);

  return {
    onBoard: board.length,
    applied: board.filter((item) => item.appliedAt !== null).length,
    answered: board.filter((item) => ANSWERED_STATUSES.includes(item.status)).length,
    averageScore: scores.length === 0 ? null : Math.round(sum / scores.length),
  };
}

// Filtro do MCP (listar_candidaturas): sem status, esconde as fechadas (RN-F3);
// com status, devolve só as daquele status (inclusive "fechada").
export function filterByStatus<T extends { status: ApplicationStatus }>(
  items: T[],
  status?: ApplicationStatus,
): T[] {
  if (status) return items.filter((item) => item.status === status);
  return items.filter((item) => item.status !== ARCHIVED_STATUS);
}
