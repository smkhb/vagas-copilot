import { describe, expect, it } from "vitest";
import { areasForRoles, canonicalSkills, computeSkillGaps, type MarketJob } from "./gaps";

function job(skills: string[], extra: Partial<MarketJob> = {}): MarketJob {
  return { title: "Desenvolvedor Júnior", skills, isInternational: false, ...extra };
}

describe("areasForRoles", () => {
  it("deduz as áreas dos cargos e inclui fullstack para front/back", () => {
    expect(areasForRoles(["Front-end", "dados"])).toEqual(["dados", "frontend", "fullstack"]);
  });

  it("devolve null quando nenhum cargo indica área", () => {
    expect(areasForRoles(["desenvolvedor", "estagiário"])).toBeNull();
    expect(areasForRoles([])).toBeNull();
  });

  it("não repete áreas", () => {
    expect(areasForRoles(["frontend", "front end"])).toEqual(["frontend", "fullstack"]);
  });
});

describe("canonicalSkills", () => {
  it("converte sinônimos para o nome do dicionário", () => {
    expect(canonicalSkills(["reactjs", "ts"])).toEqual(new Set(["React", "TypeScript"]));
  });

  it("aceita o nome exato mesmo quando o dicionário ignora o nome no texto", () => {
    expect(canonicalSkills(["Go"]).has("Go")).toBe(true);
  });

  it("ignora o que não está no dicionário", () => {
    expect(canonicalSkills(["Comunicação"]).size).toBe(0);
  });
});

describe("computeSkillGaps", () => {
  const jobs: MarketJob[] = [
    job(["React", "TypeScript", "Docker"]),
    job(["React", "Docker"]),
    job(["React", "AWS"], { isInternational: true }),
    job(["Python"]),
  ];

  it("calcula a % de vagas por skill, ordenando da mais pedida", () => {
    const result = computeSkillGaps(jobs, ["React"]);
    expect(result.totalJobs).toBe(4);
    expect(result.skills.map((s) => [s.skill, s.percent])).toEqual([
      ["React", 75],
      ["Docker", 50],
      ["AWS", 25],
      ["Python", 25],
      ["TypeScript", 25],
    ]);
  });

  it("separa nacional e internacional", () => {
    const react = computeSkillGaps(jobs, []).skills.find((s) => s.skill === "React")!;
    expect(react.percentNacional).toBe(67); // 2 de 3
    expect(react.percentInternacional).toBe(100); // 1 de 1
  });

  it("marca o que você tem e escolhe as 3 mais pedidas que faltam", () => {
    const result = computeSkillGaps(jobs, ["reactjs", "Python"]);
    expect(result.skills.find((s) => s.skill === "React")!.hasSkill).toBe(true);
    expect(result.toStudy.map((s) => s.skill)).toEqual(["Docker", "AWS", "TypeScript"]);
  });

  it("ignora vagas sênior e pleno", () => {
    const result = computeSkillGaps([...jobs, job(["Kubernetes"], { title: "Dev Sênior" })], []);
    expect(result.totalJobs).toBe(4);
    expect(result.skills.some((s) => s.skill === "Kubernetes")).toBe(false);
  });

  it("conta a skill uma vez por vaga e aguenta lista vazia", () => {
    expect(computeSkillGaps([job(["React", "React"])], []).skills[0].count).toBe(1);
    const empty = computeSkillGaps([], ["React"]);
    expect(empty).toMatchObject({ totalJobs: 0, skills: [], toStudy: [] });
  });
});
