import { describe, expect, it } from "vitest";
import { getMaxManualAddsPerDay, isOverDailyLimit } from "./limits";

describe("limite diário de vagas adicionadas", () => {
  it("RN-M11: daily limit is enforced", () => {
    // Já adicionei 20 hoje → a 21ª é bloqueada.
    expect(isOverDailyLimit(20, 20)).toBe(true);
    expect(isOverDailyLimit(19, 20)).toBe(false);
    expect(isOverDailyLimit(0, 20)).toBe(false);
  });

  it("lê o limite do ambiente, com padrão 20", () => {
    expect(getMaxManualAddsPerDay("5")).toBe(5);
    expect(getMaxManualAddsPerDay(undefined)).toBe(20);
    expect(getMaxManualAddsPerDay("abc")).toBe(20);
    expect(getMaxManualAddsPerDay("0")).toBe(20);
    expect(getMaxManualAddsPerDay("-3")).toBe(20);
  });
});
