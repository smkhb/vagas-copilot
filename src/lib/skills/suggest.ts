import { SKILLS } from "@/config/skills";
import { extractSkills, normalizeText } from "@/lib/insights/skills";

// As duas listas de skills do perfil (§12.1):
// - skills: o que eu confirmei que sei
// - dismissed: o que eu removi e não quero ver de novo como sugestão
export type SkillState = { skills: string[]; dismissed: string[] };

// Mostrada quando o CV tem skills, mas nenhuma sobrou como sugestão
// (diferente do RN-S6, em que o CV não tem nenhuma skill do dicionário).
export const ALL_SKILLS_IN_PROFILE =
  "Todas as skills do seu CV já estão no seu perfil (ou foram removidas por você).";

// Compara skills sem diferenciar maiúsculas/acentos: "docker" e "Docker" são a mesma.
function sameSkill(a: string, b: string): boolean {
  return normalizeText(a.trim()) === normalizeText(b.trim());
}

function includesSkill(list: string[], skill: string): boolean {
  return list.some((item) => sameSkill(item, skill));
}

function withoutSkills(list: string[], toRemove: string[]): string[] {
  return list.filter((item) => !includesSkill(toRemove, item));
}

// Acrescenta no fim, na ordem dada, só o que ainda não está na lista.
function appendUnique(list: string[], toAdd: string[]): string[] {
  const result = [...list];
  for (const skill of toAdd) {
    if (!includesSkill(result, skill)) result.push(skill);
  }
  return result;
}

// "reactjs" digitado à mão vira "React". Só converte quando o texto inteiro é
// o nome ou um alias do dicionário; senão mantém como a pessoa escreveu.
export function canonicalSkill(input: string): string {
  const typed = normalizeText(input.trim());
  const match = SKILLS.find(
    (skill) => normalizeText(skill.name) === typed || (skill.aliases ?? []).includes(typed),
  );
  return match?.name ?? input.trim();
}

// Sugestões = skills do CV − skills do perfil − skills dispensadas.
// Pura: não grava nada (RN-S2); quem chama decide o que fazer com o resultado.
export function suggestSkills(cvText: string, current: string[], dismissed: string[]): string[] {
  // extractSkills já devolve nomes canônicos, sem repetição (RN-S1, RN-S7).
  // withoutSkills compara sem diferenciar maiúsculas: "react" digitado à mão
  // no perfil já conta como "React" e não volta como sugestão.
  return withoutSkills(extractSkills(cvText), [...current, ...dismissed]);
}

export type CvPreview = { suggested: string[]; previouslyRemoved: string[] };

// CORE: prévia de um CV novo (RN-S4 ajustada). Além das sugestões normais,
// devolve as skills do CV que eu tinha removido: elas aparecem desmarcadas,
// como "removida antes", e só voltam ao perfil se eu marcar.
export function buildCvPreview(
  cvText: string,
  current: string[],
  dismissed: string[],
): CvPreview {
  const previouslyRemoved = extractSkills(cvText).filter(
    (skill) => includesSkill(dismissed, skill) && !includesSkill(current, skill),
  );
  return { suggested: suggestSkills(cvText, current, dismissed), previouslyRemoved };
}

// CORE: confirmar sugestões (RN-S2, RN-S3, RN-S4).
// - aceitas entram no fim de skills (nunca apaga as que já estavam)
// - rejeitadas (desmarcadas) vão para dismissed
// - aceitas saem de dismissed, caso estivessem lá
export function confirmSkills(
  state: SkillState,
  accepted: string[],
  rejected: string[],
): SkillState {
  const rejectedOnly = withoutSkills(rejected, accepted);
  return {
    skills: appendUnique(state.skills, accepted),
    dismissed: appendUnique(withoutSkills(state.dismissed, accepted), rejectedOnly),
  };
}

// CORE: adicionar à mão (RN-S5): entra em skills e sai de dismissed.
export function addSkill(state: SkillState, input: string): SkillState {
  const skill = canonicalSkill(input);
  if (!skill) return state;
  return {
    skills: appendUnique(state.skills, [skill]),
    dismissed: withoutSkills(state.dismissed, [skill]),
  };
}

// CORE: o formulário do onboarding manda a lista completa de skills (texto) e as
// sugestões do CV que foram desmarcadas. Traduz isso no novo estado:
// - cada skill do formulário entra (canônica) e sai de dismissed (RN-S5)
// - skill que estava no perfil e sumiu do formulário foi removida → dismissed (RN-S4)
// - sugestão desmarcada → dismissed, a não ser que eu a tenha digitado no campo
export function applyProfileForm(
  state: SkillState,
  formSkills: string[],
  rejected: string[],
): SkillState {
  let next: SkillState = { skills: [], dismissed: state.dismissed };
  for (const skill of formSkills) next = addSkill(next, skill);

  const removed = state.skills.filter((skill) => !includesSkill(next.skills, skill));
  const rejectedNotTyped = withoutSkills(rejected.map(canonicalSkill), next.skills);
  return {
    skills: next.skills,
    dismissed: appendUnique(next.dismissed, [...removed, ...rejectedNotTyped]),
  };
}

// CORE: remover (RN-S4): sai de skills e vai para dismissed.
export function removeSkill(state: SkillState, input: string): SkillState {
  // Guarda em dismissed o nome como estava no perfil ("Docker", não "docker").
  const skill = state.skills.find((item) => sameSkill(item, input)) ?? canonicalSkill(input);
  return {
    skills: withoutSkills(state.skills, [skill]),
    dismissed: appendUnique(state.dismissed, [skill]),
  };
}
