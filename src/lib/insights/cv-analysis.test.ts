import { describe, expect, it } from "vitest";
import {
  buildCvAnalysisPrompt,
  overallScore,
  parseCvAnalysisResponse,
  type CvAnalysisResponse,
} from "./cv-analysis";

const tip = { antes: "Fiz um site", depois: "Criei um site em React usado por [X] pessoas", motivo: "Mostra impacto" };

const valid: CvAnalysisResponse = {
  experiencia: { nota: 70, comentario: "Projetos bem descritos." },
  tecnologias: { nota: 60, comentario: "Lista boa, pouco contexto." },
  resultados: { nota: 21, comentario: "Sem números." },
  dicas: [tip, tip, tip],
};

describe("overallScore", () => {
  it("é a média arredondada das 3 notas", () => {
    expect(overallScore(valid)).toBe(50); // (70 + 60 + 21) / 3 = 50,33
  });
});

describe("parseCvAnalysisResponse", () => {
  it("aceita uma resposta válida e acrescenta a nota geral", () => {
    expect(parseCvAnalysisResponse(JSON.stringify(valid))).toEqual({ ...valid, score: 50 });
  });

  it("rejeita JSON quebrado", () => {
    expect(parseCvAnalysisResponse("{ nota: ")).toBeNull();
  });

  it("rejeita nota fora de 0–100", () => {
    const bad = { ...valid, resultados: { nota: 120, comentario: "x" } };
    expect(parseCvAnalysisResponse(JSON.stringify(bad))).toBeNull();
  });

  it("exige exatamente 3 dicas", () => {
    expect(parseCvAnalysisResponse(JSON.stringify({ ...valid, dicas: [tip, tip] }))).toBeNull();
  });

  it("rejeita quando falta uma parte", () => {
    const withoutExperiencia = { ...valid, experiencia: undefined };
    expect(parseCvAnalysisResponse(JSON.stringify(withoutExperiencia))).toBeNull();
  });
});

describe("buildCvAnalysisPrompt", () => {
  it("coloca o CV dentro de <cv>", () => {
    expect(buildCvAnalysisPrompt("Meu CV")).toBe("<cv>\nMeu CV\n</cv>");
  });

  it("corta CVs muito longos", () => {
    expect(buildCvAnalysisPrompt("a".repeat(50_000)).length).toBeLessThan(10_000);
  });
});
