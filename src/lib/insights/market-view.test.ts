import { describe, expect, it } from "vitest";
import type { MarketJob, SkillStat } from "./gaps";
import {
  filterByOrigin,
  marketFit,
  marketHref,
  nextGaps,
  parseMarketParams,
} from "./market-view";

function job(isInternational: boolean): MarketJob {
  return { title: "Desenvolvedor Júnior", skills: ["React"], isInternational };
}

function stat(skill: string, hasSkill: boolean): SkillStat {
  return {
    skill,
    count: 1,
    percent: 10,
    percentNacional: 10,
    percentInternacional: 0,
    hasSkill,
  };
}

describe("parseMarketParams", () => {
  it("lê a origem e o ?todas=1", () => {
    expect(parseMarketParams({ origem: "internacional", todas: "1" })).toEqual({
      origem: "internacional",
      showAll: true,
    });
  });

  it("ignora valores inválidos e repetidos", () => {
    expect(parseMarketParams({ origem: "marte", todas: "sim" })).toEqual({
      origem: undefined,
      showAll: false,
    });
    expect(
      parseMarketParams({ origem: ["nacional", "internacional"] }).origem,
    ).toBe("nacional");
  });
});

describe("marketHref", () => {
  it("monta o link só com os parâmetros usados", () => {
    expect(marketHref(undefined, false)).toBe("/mercado");
    expect(marketHref("nacional", true)).toBe(
      "/mercado?origem=nacional&todas=1",
    );
  });
});

describe("filterByOrigin", () => {
  const jobs = [job(false), job(true), job(false)];

  it("sem origem devolve todas", () => {
    expect(filterByOrigin(jobs, undefined)).toHaveLength(3);
  });

  it("separa nacionais e internacionais", () => {
    expect(filterByOrigin(jobs, "nacional")).toHaveLength(2);
    expect(filterByOrigin(jobs, "internacional")).toHaveLength(1);
  });
});

describe("marketFit", () => {
  it("conta só entre as 20 mais pedidas", () => {
    const skills = [
      ...Array.from({ length: 20 }, (_, i) => stat(`S${i}`, i < 13)),
      stat("Fora do top", true),
    ];
    expect(marketFit(skills)).toEqual({ have: 13, total: 20 });
  });

  it("com menos de 20 skills, o total é o que existe", () => {
    expect(marketFit([stat("A", true), stat("B", false)])).toEqual({
      have: 1,
      total: 2,
    });
    expect(marketFit([])).toEqual({ have: 0, total: 0 });
  });
});

describe("nextGaps", () => {
  it("pula as 3 de 'Estude primeiro' e devolve até 6 que faltam", () => {
    const skills = [
      stat("Tem", true),
      ...Array.from({ length: 12 }, (_, i) => stat(`F${i}`, false)),
    ];
    expect(nextGaps(skills).map((s) => s.skill)).toEqual([
      "F3",
      "F4",
      "F5",
      "F6",
      "F7",
      "F8",
    ]);
  });

  it("com 3 lacunas ou menos, não sobra nenhuma", () => {
    expect(
      nextGaps([stat("A", false), stat("B", false), stat("C", true)]),
    ).toEqual([]);
  });
});
