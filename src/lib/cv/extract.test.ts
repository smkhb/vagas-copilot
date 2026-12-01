import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { cleanCvText, extractCvText } from "./extract";

describe("cleanCvText", () => {
  it("junta espaços repetidos e tira espaços nas pontas das linhas", () => {
    expect(cleanCvText("Ana   Souza \n  Dev\tFront")).toBe("Ana Souza\nDev Front");
  });

  it("limita linhas em branco seguidas a uma", () => {
    expect(cleanCvText("Experiência\n\n\n\nProjetos")).toBe("Experiência\n\nProjetos");
  });

  it("normaliza quebras de linha do Windows e remove caracteres nulos", () => {
    expect(cleanCvText("a\r\nb\u0000c\r")).toBe("a\nbc");
  });
});

describe("extractCvText", () => {
  it("extrai o texto de um PDF de exemplo", async () => {
    const pdf = new Uint8Array(
      readFileSync(new URL("./__fixtures__/cv-exemplo.pdf", import.meta.url)),
    );
    const text = await extractCvText(pdf);
    expect(text).toContain("Ana Souza");
    expect(text).toContain("React");
  });

  it("não esvazia o buffer recebido (ele ainda é usado no upload)", async () => {
    const pdf = new Uint8Array(
      readFileSync(new URL("./__fixtures__/cv-exemplo.pdf", import.meta.url)),
    );
    const sizeBefore = pdf.byteLength;
    await extractCvText(pdf);
    expect(pdf.byteLength).toBe(sizeBefore);
  });
});
