import { describe, expect, it } from "vitest";
import {
  applicationStats,
  filterByStatus,
  groupByStatus,
  nextAppliedAt,
  statusSchema,
  type ApplicationStatus,
} from "./status";

const now = new Date("2026-12-02T12:00:00Z");
const before = new Date("2026-11-20T12:00:00Z");

describe("nextAppliedAt", () => {
  it("marca a data na primeira vez que sai de 'salva'", () => {
    expect(nextAppliedAt(null, "aplicada", now)).toEqual(now);
    // Pular direto para entrevista também conta como aplicada.
    expect(nextAppliedAt(null, "entrevista", now)).toEqual(now);
  });

  it("continua sem data enquanto está 'salva'", () => {
    expect(nextAppliedAt(null, "salva", now)).toBeNull();
  });

  it("nunca muda uma data que já existe", () => {
    expect(nextAppliedAt(before, "oferta", now)).toEqual(before);
    expect(nextAppliedAt(before, "salva", now)).toEqual(before);
  });

  it("RN-F1: closing a saved job does not set applied_at", () => {
    expect(nextAppliedAt(null, "fechada", now)).toBeNull();
  });

  it("RN-F1: closing keeps an existing applied_at", () => {
    expect(nextAppliedAt(before, "fechada", now)).toEqual(before);
  });
});

describe("groupByStatus", () => {
  it("cria todas as colunas, mesmo vazias, e mantém a ordem", () => {
    const groups = groupByStatus([
      { id: 1, status: "aplicada" as const },
      { id: 2, status: "salva" as const },
      { id: 3, status: "aplicada" as const },
    ]);
    expect(groups.columns.aplicada.map((a) => a.id)).toEqual([1, 3]);
    expect(groups.columns.salva.map((a) => a.id)).toEqual([2]);
    expect(groups.columns.oferta).toEqual([]);
  });

  it("RN-F2: board columns exclude fechada", () => {
    const groups = groupByStatus([]);
    expect(Object.keys(groups.columns)).toEqual([
      "salva",
      "aplicada",
      "entrevista",
      "oferta",
      "rejeitada",
    ]);
  });

  it("RN-F2: closed applications are not in any board column", () => {
    const groups = groupByStatus([
      { id: 1, status: "salva" as const },
      { id: 2, status: "fechada" as const },
    ]);
    const inColumns = Object.values(groups.columns).flat().map((a) => a.id);
    expect(inColumns).toEqual([1]);
    expect(groups.closed.map((a) => a.id)).toEqual([2]);
  });
});

describe("filterByStatus (MCP)", () => {
  const items = [
    { id: 1, status: "salva" as const },
    { id: 2, status: "fechada" as const },
    { id: 3, status: "aplicada" as const },
  ];

  it("RN-F3: MCP hides closed applications by default", () => {
    expect(filterByStatus(items).map((a) => a.id)).toEqual([1, 3]);
  });

  it("RN-F3: MCP with status fechada returns only closed ones", () => {
    expect(filterByStatus(items, "fechada").map((a) => a.id)).toEqual([2]);
    expect(filterByStatus(items, "salva").map((a) => a.id)).toEqual([1]);
  });
});

describe("statusSchema", () => {
  it("só aceita status conhecidos", () => {
    expect(statusSchema.safeParse("entrevista").success).toBe(true);
    expect(statusSchema.safeParse("contratado").success).toBe(false);
  });
});

describe("applicationStats", () => {
  const item = (status: ApplicationStatus, score: number | null, appliedAt: Date | null) => ({
    status,
    score,
    appliedAt,
  });

  it("counts the board, the applied ones and the answered ones", () => {
    const stats = applicationStats([
      item("salva", 84, null),
      item("aplicada", 92, before),
      item("aplicada", 62, before),
      item("entrevista", 70, before),
      item("oferta", 80, before),
      item("rejeitada", 72, before),
    ]);
    expect(stats.onBoard).toBe(6);
    expect(stats.applied).toBe(5);
    // Resposta = entrevista, oferta ou rejeitada.
    expect(stats.answered).toBe(3);
  });

  it("rounds the average score and skips items without a score", () => {
    // (84 + 92 + 62 + 35 + 65 + 72 + 78) / 7 = 69,7 → 70 (o mockup)
    const stats = applicationStats([
      item("salva", 84, null),
      item("aplicada", 92, before),
      item("aplicada", 62, before),
      item("aplicada", 35, before),
      item("aplicada", 65, before),
      item("rejeitada", 72, before),
      item("rejeitada", 78, before),
      item("salva", null, null),
    ]);
    expect(stats.averageScore).toBe(70);
  });

  it("has no average when no item has a score", () => {
    expect(applicationStats([item("salva", null, null)]).averageScore).toBeNull();
    expect(applicationStats([]).averageScore).toBeNull();
  });

  it("ignores closed applications in every number", () => {
    const stats = applicationStats([
      item("aplicada", 60, before),
      item("fechada", 100, before),
      item("fechada", 20, null),
    ]);
    expect(stats).toEqual({ onBoard: 1, applied: 1, answered: 0, averageScore: 60 });
  });

  it("still counts as applied a card moved back to 'salva'", () => {
    // Voltar para "salva" não apaga o applied_at (nextAppliedAt).
    expect(applicationStats([item("salva", null, before)]).applied).toBe(1);
  });
});
