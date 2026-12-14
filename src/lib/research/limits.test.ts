import { describe, expect, it } from "vitest";
import { getMaxAutoResearchPerDay, getMaxPastedResearchPerDay, getMaxWebResearchPerDay } from "./limits";

describe("limites da pesquisa (RN-P7)", () => {
  it("usa os padrões 3 (web) e 10 (colado) sem variável de ambiente", () => {
    expect(getMaxWebResearchPerDay(undefined)).toBe(3);
    expect(getMaxPastedResearchPerDay(undefined)).toBe(10);
  });

  it.each(["0", "-1", "abc", "2.5", ""])("ignora valor inválido %j", (raw) => {
    expect(getMaxWebResearchPerDay(raw)).toBe(3);
  });

  it("aceita valor válido do ambiente", () => {
    expect(getMaxWebResearchPerDay("5")).toBe(5);
  });
});

describe("limite da pesquisa automática (§12.6)", () => {
  it("RN-A6: auto limit reads from env", () => {
    expect(getMaxAutoResearchPerDay("5")).toBe(5);
    expect(getMaxAutoResearchPerDay(undefined)).toBe(20);
    expect(getMaxAutoResearchPerDay("abc")).toBe(20);
  });
});
