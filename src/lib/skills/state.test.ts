import { describe, expect, it } from "vitest";
import { extractSkills } from "@/lib/insights/skills";
import {
  addSkill,
  applyProfileForm,
  canonicalSkill,
  confirmSkills,
  removeSkill,
  suggestSkills,
} from "./suggest";

// Testes de apoio das funções de estado (os de aceitação estão em suggest.test.ts).
describe("canonicalSkill", () => {
  it("converte nome ou alias exato para o nome canônico", () => {
    expect(canonicalSkill(" reactjs ")).toBe("React");
    expect(canonicalSkill("POSTGRES")).toBe("PostgreSQL");
  });

  it("mantém como foi digitado quando não está no dicionário", () => {
    expect(canonicalSkill("Figma Avançado")).toBe("Figma Avançado");
  });
});

describe("confirmSkills", () => {
  it("põe as desmarcadas em dismissed e tira de lá as aceitas", () => {
    const state = { skills: ["TypeScript"], dismissed: ["React"] };
    expect(confirmSkills(state, ["React"], ["Docker"])).toEqual({
      skills: ["TypeScript", "React"],
      dismissed: ["Docker"],
    });
  });

  it("não duplica skill que já está no perfil (sem diferenciar maiúsculas)", () => {
    const state = { skills: ["react"], dismissed: [] };
    expect(confirmSkills(state, ["React"], []).skills).toEqual(["react"]);
  });
});

describe("addSkill / removeSkill", () => {
  it("adicionar canonicaliza e não duplica", () => {
    expect(addSkill({ skills: ["React"], dismissed: [] }, "reactjs")).toEqual({
      skills: ["React"],
      dismissed: [],
    });
  });

  it("remover guarda em dismissed o nome como estava no perfil", () => {
    expect(removeSkill({ skills: ["Docker"], dismissed: [] }, "docker")).toEqual({
      skills: [],
      dismissed: ["Docker"],
    });
  });
});

describe("suggestSkills: CV com skills que já estão no perfil", () => {
  it("devolve [] mesmo com skills no CV (caso diferente do RN-S6)", () => {
    const cv = "Experiência com React e Docker";
    expect(extractSkills(cv)).not.toEqual([]);
    expect(suggestSkills(cv, ["react"], ["Docker"])).toEqual([]);
  });
});

describe("applyProfileForm", () => {
  it("skill apagada do campo vai para dismissed; digitada sai de dismissed", () => {
    const state = { skills: ["React", "Docker"], dismissed: ["Git"] };
    expect(applyProfileForm(state, ["React", "git"], [])).toEqual({
      skills: ["React", "Git"],
      dismissed: ["Docker"],
    });
  });

  it("sugestão desmarcada vai para dismissed, a não ser que tenha sido digitada", () => {
    const state = { skills: [], dismissed: [] };
    expect(applyProfileForm(state, ["React", "Docker"], ["Docker", "Python"])).toEqual({
      skills: ["React", "Docker"],
      dismissed: ["Python"],
    });
  });
});
