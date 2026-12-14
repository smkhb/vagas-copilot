import { describe, expect, it } from "vitest";
import { jobListHref, parseJobFilters, parseSelectedJobId } from "./filters";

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

describe("parseSelectedJobId", () => {
  const id = "3f2b8c1e-9a4d-4c7e-8b1a-2d5e6f7a8b9c";

  it("aceita um UUID", () => {
    expect(parseSelectedJobId({ v: id })).toBe(id);
  });

  it("pega o primeiro quando vem repetido", () => {
    expect(parseSelectedJobId({ v: [id, "outro"] })).toBe(id);
  });

  it.each([undefined, "", "123", "<script>"])("ignora %s", (v) => {
    expect(parseSelectedJobId({ v })).toBeUndefined();
  });
});

describe("jobListHref", () => {
  it("só a vaga quando não há filtros", () => {
    expect(jobListHref({}, "abc")).toBe("/vagas?v=abc");
  });

  it("mantém os filtros atuais", () => {
    expect(jobListHref({ origem: "nacional", fonte: "gupy", min: 70 }, "abc")).toBe(
      "/vagas?origem=nacional&fonte=gupy&min=70&v=abc",
    );
  });
});
