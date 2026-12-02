import { describe, expect, it } from "vitest";
import { buildCoverLetterPrompt, parseCoverLetterResponse } from "./cover-letter";

const carta = "Olá, equipe da ACME! ".repeat(15).trim();
const valid = {
  resumo: ["Você usa React.", "Tem projeto com Node.", "A vaga é júnior."],
  carta,
};

describe("parseCoverLetterResponse", () => {
  it("aceita uma resposta no formato certo", () => {
    expect(parseCoverLetterResponse(JSON.stringify(valid))).toEqual(valid);
  });

  it.each([
    ["texto que não é JSON", "Prezados,"],
    ["resumo com 2 tópicos", JSON.stringify({ ...valid, resumo: ["a", "b"] })],
    ["carta curta demais", JSON.stringify({ ...valid, carta: "Oi, quero a vaga." })],
    ["carta longa demais", JSON.stringify({ ...valid, carta: "a".repeat(3000) })],
    ["sem carta", JSON.stringify({ resumo: valid.resumo })],
  ])("rejeita %s", (_name, text) => {
    expect(parseCoverLetterResponse(text)).toBeNull();
  });
});

describe("buildCoverLetterPrompt", () => {
  const profile = {
    fullName: "Ana Souza",
    headline: null,
    seniority: "estagio" as const,
    skills: ["React", "Node.js"],
    cvText: "Projeto X com React",
  };
  const job = { title: "Estágio Front-end", company: "ACME", location: null, description: "React" };

  it("inclui nome, CV e vaga", () => {
    const prompt = buildCoverLetterPrompt(profile, job, null);
    expect(prompt).toContain("Nome: Ana Souza");
    expect(prompt).toContain("Senioridade: estágio");
    expect(prompt).toContain("Projeto X com React");
    expect(prompt).toContain("Empresa: ACME");
    expect(prompt).not.toContain("<analise_previa>");
  });

  it("inclui a análise do match quando existe", () => {
    const prompt = buildCoverLetterPrompt(profile, job, {
      reasons: ["Usa React"],
      missingSkills: ["Docker"],
    });
    expect(prompt).toContain("Motivos do encaixe: Usa React");
    expect(prompt).toContain("Skills que faltam: Docker");
  });
});
