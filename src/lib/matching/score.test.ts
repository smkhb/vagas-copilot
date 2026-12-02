import { describe, expect, it } from "vitest";
import { buildScoreUserPrompt, MAX_JOB_CHARS, truncate } from "./prompts";
import { parseScoreResponse } from "./score";

const valid = {
  score: 82,
  reasons: ["Você já usa React.", "A vaga é júnior.", "É remota, como você prefere."],
  missing_skills: ["Docker"],
};

describe("parseScoreResponse", () => {
  it("aceita uma resposta no formato certo", () => {
    expect(parseScoreResponse(JSON.stringify(valid))).toEqual(valid);
  });

  it("tira espaços das strings", () => {
    const result = parseScoreResponse(
      JSON.stringify({ ...valid, missing_skills: ["  Docker "] }),
    );
    expect(result?.missing_skills).toEqual(["Docker"]);
  });

  it.each([
    ["texto que não é JSON", "Nota: 80"],
    ["nota acima de 100", JSON.stringify({ ...valid, score: 120 })],
    ["nota negativa", JSON.stringify({ ...valid, score: -1 })],
    ["nota quebrada", JSON.stringify({ ...valid, score: 80.5 })],
    ["menos de 3 motivos", JSON.stringify({ ...valid, reasons: ["Só um"] })],
    ["mais de 3 motivos", JSON.stringify({ ...valid, reasons: ["a", "b", "c", "d"] })],
    ["sem missing_skills", JSON.stringify({ score: 50, reasons: valid.reasons })],
    ["motivo vazio", JSON.stringify({ ...valid, reasons: ["a", "b", "  "] })],
  ])("rejeita %s", (_name, text) => {
    expect(parseScoreResponse(text)).toBeNull();
  });
});

describe("prompts", () => {
  it("truncate só corta textos longos", () => {
    expect(truncate("curto", 10)).toBe("curto");
    expect(truncate("a".repeat(20), 10)).toBe(`${"a".repeat(10)}\n[…texto cortado]`);
  });

  it("monta o prompt com perfil, CV e vaga cortada", () => {
    const prompt = buildScoreUserPrompt(
      {
        seniority: "junior",
        targetRoles: ["Front-end"],
        skills: ["React"],
        workplacePref: "remoto",
        locations: [],
        cvText: "Meu CV",
      },
      {
        title: "Dev Júnior",
        company: "ACME",
        location: null,
        workplaceType: null,
        description: "x".repeat(MAX_JOB_CHARS + 100),
        skills: [],
      },
    );
    expect(prompt).toContain("Senioridade: júnior");
    expect(prompt).toContain("<cv>\nMeu CV\n</cv>");
    expect(prompt).toContain("Empresa: ACME");
    expect(prompt).toContain("[…texto cortado]");
  });
});
