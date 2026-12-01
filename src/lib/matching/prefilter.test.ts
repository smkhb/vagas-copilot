import { describe, expect, it } from "vitest";
import {
  isSeniorTitle,
  matchesWorkplace,
  mentionsProfile,
  passesPrefilter,
  type PrefilterJob,
  type PrefilterProfile,
} from "./prefilter";

const profile: PrefilterProfile = {
  targetRoles: ["Front-end"],
  skills: ["React", "TypeScript", "C#"],
  workplacePref: "qualquer",
};

function job(overrides: Partial<PrefilterJob> = {}): PrefilterJob {
  return {
    title: "Desenvolvedor Júnior",
    description: "Vamos usar React no dia a dia.",
    workplaceType: "remoto",
    ...overrides,
  };
}

describe("isSeniorTitle", () => {
  it.each([
    "Desenvolvedor Sênior",
    "Dev Front-end SR",
    "Desenvolvedor Pleno",
    "Especialista em Back-end",
    "Engenheiro de Software (Sr.)",
    "Engenheiro de Software Pl. (Full Stack)",
  ])("descarta %s", (title) => {
    expect(isSeniorTitle(title)).toBe(true);
  });

  it.each([
    "Desenvolvedor Júnior",
    "Estágio em Desenvolvimento",
    "Analista de Sistemas",
    "Desenvolvedor PL/SQL Júnior",
  ])(
    "mantém %s",
    (title) => {
      expect(isSeniorTitle(title)).toBe(false);
    },
  );
});

describe("mentionsProfile", () => {
  it("acha skill na descrição, sem diferenciar maiúsculas", () => {
    expect(mentionsProfile(job({ description: "stack: REACT e node" }), profile)).toBe(true);
  });

  it("acha cargo no título, ignorando acento e caixa", () => {
    expect(
      mentionsProfile(job({ title: "Dev FRONT-END", description: "nada" }), profile),
    ).toBe(true);
  });

  it("ignora hífen: 'Backend' no perfil casa com 'Back-end' na vaga", () => {
    const backend = { ...profile, targetRoles: ["Backend"], skills: [] };
    expect(mentionsProfile(job({ title: "Dev Back-end Jr", description: "" }), backend)).toBe(
      true,
    );
  });

  it("acha skills com símbolos como C#", () => {
    expect(mentionsProfile(job({ description: "Experiência com C# e .NET" }), profile)).toBe(
      true,
    );
  });

  it("não casa pedaço de palavra", () => {
    // "react" dentro de "reactive" não conta.
    expect(
      mentionsProfile(job({ title: "Dev", description: "Programação reactive em Java" }), profile),
    ).toBe(false);
  });
});

describe("matchesWorkplace", () => {
  it("'qualquer' aceita tudo", () => {
    expect(matchesWorkplace(job({ workplaceType: "presencial" }), profile)).toBe(true);
  });

  it("aceita o mesmo tipo e vagas sem tipo informado", () => {
    const remoto = { ...profile, workplacePref: "remoto" as const };
    expect(matchesWorkplace(job({ workplaceType: "remoto" }), remoto)).toBe(true);
    expect(matchesWorkplace(job({ workplaceType: null }), remoto)).toBe(true);
    expect(matchesWorkplace(job({ workplaceType: "presencial" }), remoto)).toBe(false);
  });

  it("vaga remota serve para qualquer preferência", () => {
    const hibrido = { ...profile, workplacePref: "hibrido" as const };
    expect(matchesWorkplace(job({ workplaceType: "remoto" }), hibrido)).toBe(true);
    expect(matchesWorkplace(job({ workplaceType: "presencial" }), hibrido)).toBe(false);
  });
});

describe("passesPrefilter", () => {
  it("passa vaga júnior que menciona o perfil", () => {
    expect(passesPrefilter(job(), profile)).toBe(true);
  });

  it("barra vaga sênior mesmo mencionando o perfil", () => {
    expect(passesPrefilter(job({ title: "Desenvolvedor React Sênior" }), profile)).toBe(false);
  });

  it("barra vaga que não fala de nada do perfil", () => {
    expect(
      passesPrefilter(job({ title: "Dev Java", description: "Spring Boot" }), profile),
    ).toBe(false);
  });
});
