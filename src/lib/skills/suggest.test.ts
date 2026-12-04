import { describe, expect, it } from "vitest";
import {
  addSkill,
  applyProfileForm,
  buildCvPreview,
  confirmSkills,
  removeSkill,
  suggestSkills,
  type SkillState,
} from "./suggest";

// Testes de aceitação da §12.1 do SPEC. Aprovados: não mudar para fazer o código passar.
describe("§12.1 skills extraídas do CV", () => {
  it("RN-S1: extracts canonical skills from CV text", () => {
    expect(suggestSkills("Experiência com React.js, Node e PostgreSQL", [], [])).toEqual([
      "React",
      "Node.js",
      "PostgreSQL",
    ]);
  });

  it("RN-S2: suggestions are not saved before confirmation", () => {
    const state: SkillState = { skills: [], dismissed: [] };

    const suggestions = suggestSkills("Projetos com React", state.skills, state.dismissed);
    expect(suggestions).toContain("React");

    // Sem confirmar nada, o perfil continua vazio e o estado original não foi alterado.
    expect(confirmSkills(state, [], []).skills).toEqual([]);
    expect(state).toEqual({ skills: [], dismissed: [] });
  });

  it("RN-S3: new CV adds skills without removing existing ones", () => {
    const state: SkillState = { skills: ["TypeScript"], dismissed: [] };
    const suggestions = suggestSkills("Projetos com React", state.skills, state.dismissed);

    expect(confirmSkills(state, suggestions, []).skills).toEqual(["TypeScript", "React"]);
  });

  it("RN-S4: dismissed skill is not suggested again", () => {
    // Remover uma skill a coloca em dismissed...
    const afterRemove = removeSkill({ skills: ["Docker"], dismissed: [] }, "Docker");
    expect(afterRemove).toEqual({ skills: [], dismissed: ["Docker"] });

    // ...e ela não volta como sugestão num CV novo.
    const suggestions = suggestSkills("Uso Docker e React no dia a dia", [], ["Docker"]);
    expect(suggestions).not.toContain("Docker");
    expect(suggestions).toContain("React");
  });

  it("RN-S4: dismissed skill comes back unchecked on a new CV", () => {
    // Na prévia do CV, Docker volta como "removida antes" (desmarcada) e React como sugestão.
    expect(buildCvPreview("Uso Docker e React no dia a dia", [], ["Docker"])).toEqual({
      suggested: ["React"],
      previouslyRemoved: ["Docker"],
    });

    // Sem marcar Docker, ele continua em dismissed e fora de skills.
    const state: SkillState = { skills: [], dismissed: ["Docker"] };
    expect(applyProfileForm(state, ["React"], ["Docker"])).toEqual({
      skills: ["React"],
      dismissed: ["Docker"],
    });
  });

  it("RN-S5: manual add removes skill from dismissed", () => {
    expect(addSkill({ skills: [], dismissed: ["Docker"] }, "Docker")).toEqual({
      skills: ["Docker"],
      dismissed: [],
    });
  });

  it("RN-S6: CV without known skills does not block onboarding", () => {
    // A parte de tela (mensagem e concluir o onboarding) está no teste manual.
    expect(suggestSkills("Sou uma pessoa organizada, comunicativa e curiosa.", [], [])).toEqual(
      [],
    );
  });

  it("RN-S7: aliases are deduplicated", () => {
    expect(suggestSkills("Trabalhei com reactjs e também com React", [], [])).toEqual(["React"]);
  });
});
