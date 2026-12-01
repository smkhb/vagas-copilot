import { describe, expect, it } from "vitest";
import { cvFileSchema, MAX_CV_BYTES, profileFormSchema, splitList } from "./schema";

describe("splitList", () => {
  it("separa por vírgula e tira espaços", () => {
    expect(splitList(" React ,TypeScript,Node.js ")).toEqual([
      "React",
      "TypeScript",
      "Node.js",
    ]);
  });

  it("descarta itens vazios e repetidos, mantendo o primeiro", () => {
    expect(splitList("React,, react ,REACT, Vue")).toEqual(["React", "Vue"]);
  });

  it("devolve lista vazia para texto vazio", () => {
    expect(splitList("   ")).toEqual([]);
  });
});

const validForm = {
  fullName: "Ana Souza",
  headline: "Dev front-end júnior",
  seniority: "junior",
  targetRoles: "frontend, fullstack",
  skills: "React, TypeScript",
  locations: "São Paulo",
  workplacePref: "remoto",
};

describe("profileFormSchema", () => {
  it("aceita um formulário válido e transforma as listas em arrays", () => {
    const result = profileFormSchema.parse(validForm);
    expect(result.targetRoles).toEqual(["frontend", "fullstack"]);
    expect(result.skills).toEqual(["React", "TypeScript"]);
  });

  it("exige pelo menos uma skill", () => {
    const result = profileFormSchema.safeParse({ ...validForm, skills: " , " });
    expect(result.success).toBe(false);
  });

  it("rejeita senioridade fora da lista", () => {
    const result = profileFormSchema.safeParse({ ...validForm, seniority: "senior" });
    expect(result.success).toBe(false);
  });
});

describe("cvFileSchema", () => {
  it("aceita PDF pequeno", () => {
    const file = new File(["%PDF"], "cv.pdf", { type: "application/pdf" });
    expect(cvFileSchema.safeParse(file).success).toBe(true);
  });

  it("rejeita arquivo que não é PDF", () => {
    const file = new File(["oi"], "cv.docx", { type: "application/msword" });
    expect(cvFileSchema.safeParse(file).success).toBe(false);
  });

  it("rejeita PDF maior que 4 MB", () => {
    const big = new File([new Uint8Array(MAX_CV_BYTES + 1)], "cv.pdf", {
      type: "application/pdf",
    });
    expect(cvFileSchema.safeParse(big).success).toBe(false);
  });
});
