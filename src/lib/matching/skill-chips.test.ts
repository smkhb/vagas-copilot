import { describe, expect, it } from "vitest";
import { jobSkillChips } from "@/lib/matching/skill-chips";

describe("jobSkillChips", () => {
  it("marca o que falta, o que você tem e o resto como neutro", () => {
    expect(jobSkillChips(["Node.js", "SQL", "Docker"], ["Docker"], ["node.js"])).toEqual([
      { skill: "Node.js", variant: "has" },
      { skill: "SQL", variant: "neutral" },
      { skill: "Docker", variant: "missing" },
    ]);
  });

  it("'falta' vence 'tem' quando a IA aponta a skill como lacuna", () => {
    expect(jobSkillChips(["React"], ["react"], ["React"])).toEqual([
      { skill: "React", variant: "missing" },
    ]);
  });

  it("acrescenta no fim as lacunas que não estavam nas skills da vaga, sem repetir", () => {
    expect(jobSkillChips(["REST"], ["Observabilidade", "rest "], [])).toEqual([
      { skill: "REST", variant: "missing" },
      { skill: "Observabilidade", variant: "missing" },
    ]);
  });

  it("ignora skills vazias", () => {
    expect(jobSkillChips(["", "  "], [], [])).toEqual([]);
  });
});
