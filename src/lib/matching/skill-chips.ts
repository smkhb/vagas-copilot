// Chips de "Skills da vaga" na prévia de /vagas.
// - "missing": a IA apontou que falta (missingSkills);
// - "has": está nas skills do perfil;
// - "neutral": a vaga pede, mas não sabemos se você tem.
// A comparação ignora maiúsculas e espaços nas pontas ("node.js" = "Node.js").
export type SkillChipVariant = "has" | "missing" | "neutral";

export function jobSkillChips(
  jobSkills: string[],
  missingSkills: string[],
  profileSkills: string[],
): { skill: string; variant: SkillChipVariant }[] {
  const key = (skill: string) => skill.trim().toLowerCase();
  const missing = new Set(missingSkills.map(key));
  const mine = new Set(profileSkills.map(key));

  const chips: { skill: string; variant: SkillChipVariant }[] = [];
  const seen = new Set<string>();

  // Primeiro as skills da vaga, na ordem em que vieram; depois as que faltam
  // e não estavam na lista da vaga (a IA pode citar uma skill da descrição).
  for (const skill of [...jobSkills, ...missingSkills]) {
    const k = key(skill);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    const variant = missing.has(k) ? "missing" : mine.has(k) ? "has" : "neutral";
    chips.push({ skill: skill.trim(), variant });
  }
  return chips;
}
