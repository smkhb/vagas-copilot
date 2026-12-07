import { describe, expect, it } from "vitest";
import { PASTED_MAX_CHARS, PASTED_MIN_CHARS, parseResearchResponse, pastedTextSchema } from "./schema";

const valid = {
  empresa: {
    o_que_faz: "Plataforma de pagamentos para pequenas lojas.",
    problema_que_resolve: "Cobrança simples sem maquininha.",
    stack_principal: ["Go", "React", "PostgreSQL"],
  },
  vaga: {
    stack_da_vaga: ["React", "TypeScript"],
    responsabilidades: ["Criar telas do painel do lojista", "Escrever testes"],
  },
  dica_projeto: {
    titulo: "Mini painel de cobranças",
    descricao: "Um painel que lista cobranças e mostra o status de cada uma.",
    por_que_chama_atencao: "Mostra que você entendeu o produto da empresa.",
    skills_demonstradas: ["React", "TypeScript"],
    escopo_mvp: ["Listar cobranças", "Filtrar por status", "Gráfico do mês"],
  },
};

describe("parseResearchResponse", () => {
  it("RN-P3: parses a valid research response", () => {
    expect(parseResearchResponse(JSON.stringify(valid))).toEqual(valid);
  });

  it.each([
    ["sem dica_projeto", JSON.stringify({ empresa: valid.empresa, vaga: valid.vaga })],
    [
      "escopo_mvp com 1 item",
      JSON.stringify({ ...valid, dica_projeto: { ...valid.dica_projeto, escopo_mvp: ["Listar"] } }),
    ],
    [
      "escopo_mvp com 6 itens",
      JSON.stringify({
        ...valid,
        dica_projeto: { ...valid.dica_projeto, escopo_mvp: ["a", "b", "c", "d", "e", "f"] },
      }),
    ],
    ["vaga sem stack", JSON.stringify({ ...valid, vaga: { ...valid.vaga, stack_da_vaga: [] } })],
    ["texto que não é JSON", "A empresa faz pagamentos."],
  ])("RN-P3: rejects invalid research responses (%s)", (_name, text) => {
    expect(parseResearchResponse(text)).toBeNull();
  });
});

describe("pastedTextSchema", () => {
  it.each([
    ["199 caracteres", "a".repeat(PASTED_MIN_CHARS - 1)],
    ["10.001 caracteres", "a".repeat(PASTED_MAX_CHARS + 1)],
    ["só espaços em volta de texto curto", `   ${"a".repeat(150)}   `],
  ])("RN-P2: pasted text length is validated (%s)", (_name, text) => {
    expect(pastedTextSchema.safeParse(text).success).toBe(false);
  });

  it("aceita os limites exatos", () => {
    expect(pastedTextSchema.safeParse("a".repeat(PASTED_MIN_CHARS)).success).toBe(true);
    expect(pastedTextSchema.safeParse("a".repeat(PASTED_MAX_CHARS)).success).toBe(true);
  });
});
