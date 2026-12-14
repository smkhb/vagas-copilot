import { describe, expect, it } from "vitest";
import { filterByStatus, groupByStatus, nextAppliedAt, statusSchema } from "./status";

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
