import { describe, expect, it } from "vitest";
import { parseJobFilters } from "./filters";

describe("parseJobFilters", () => {
  it("lê filtros válidos", () => {
    expect(
      parseJobFilters({ fonte: "gupy", modelo: "remoto", origem: "internacional", min: "70" }),
    ).toEqual({ fonte: "gupy", modelo: "remoto", origem: "internacional", min: 70 });
  });

  it("aceita a opção 'Adicionadas por mim'", () => {
    expect(parseJobFilters({ fonte: "minhas" })).toEqual({ fonte: "minhas" });
  });

  it("sem parâmetros, não filtra nada", () => {
    expect(parseJobFilters({})).toEqual({});
  });

  it("ignora valores inválidos em vez de quebrar a página", () => {
    expect(
      parseJobFilters({ fonte: "linkedin", modelo: "x", origem: "marte", min: "200" }),
    ).toEqual({});
    expect(parseJobFilters({ min: "abc" })).toEqual({});
  });

  it("trata vazio como 'todos' e usa só o primeiro valor repetido", () => {
    expect(parseJobFilters({ fonte: "", min: ["60", "90"] })).toEqual({ min: 60 });
  });
});
