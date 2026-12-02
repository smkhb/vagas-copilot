import { describe, expect, it } from "vitest";
import { groupByStatus, nextAppliedAt, statusSchema } from "./status";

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
});

describe("groupByStatus", () => {
  it("cria todas as colunas, mesmo vazias, e mantém a ordem", () => {
    const groups = groupByStatus([
      { id: 1, status: "aplicada" as const },
      { id: 2, status: "salva" as const },
      { id: 3, status: "aplicada" as const },
    ]);
    expect(groups.aplicada.map((a) => a.id)).toEqual([1, 3]);
    expect(groups.salva.map((a) => a.id)).toEqual([2]);
    expect(groups.oferta).toEqual([]);
    expect(Object.keys(groups)).toEqual(["salva", "aplicada", "entrevista", "oferta", "rejeitada"]);
  });
});

describe("statusSchema", () => {
  it("só aceita status conhecidos", () => {
    expect(statusSchema.safeParse("entrevista").success).toBe(true);
    expect(statusSchema.safeParse("contratado").success).toBe(false);
  });
});
