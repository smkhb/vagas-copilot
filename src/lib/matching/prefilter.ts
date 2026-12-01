import { normalizeText } from "@/lib/insights/skills";
import type { Job, Profile } from "@/lib/db/schema";

// Só os campos que o pré-filtro usa. Assim os testes não precisam montar
// um Profile/Job inteiro.
export type PrefilterProfile = Pick<Profile, "targetRoles" | "skills" | "workplacePref">;
export type PrefilterJob = Pick<Job, "title" | "description" | "workplaceType">;

// Palavras no título que indicam vaga acima de júnior.
// Já normalizadas (minúsculas, sem acento), porque comparamos com o título normalizado.
// "pl." é a abreviação de pleno ("Engenheiro de Software Pl."); com o ponto,
// para não confundir com "PL/SQL".
const SENIOR_TERMS = ["senior", "sr", "pleno", "pl.", "especialista"];

// Minúsculas, sem acento e sem hífen: assim "Back-end", "back-end" e "Backend"
// viram todos "backend" e casam entre si.
function prepare(text: string): string {
  return normalizeText(text).replaceAll("-", "");
}

// Mesma ideia de "palavra inteira" do extractSkills: antes e depois do termo
// não pode haver letra nem número. Assim "sr" não casa com "srta" nem "usr".
function containsTerm(preparedText: string, term: string): boolean {
  const escaped = prepare(term).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (!escaped) return false;
  return new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`).test(preparedText);
}

export function isSeniorTitle(title: string): boolean {
  const prepared = prepare(title);
  return SENIOR_TERMS.some((term) => containsTerm(prepared, term));
}

// A vaga fala de algum cargo ou skill do perfil?
export function mentionsProfile(job: PrefilterJob, profile: PrefilterProfile): boolean {
  const text = prepare(`${job.title}\n${job.description}`);
  return [...profile.targetRoles, ...profile.skills].some((term) => containsTerm(text, term));
}

// "qualquer" aceita tudo. Nas outras preferências, aceita:
// - vagas do mesmo tipo;
// - vagas remotas (dá para fazer de qualquer lugar, então não ferem a preferência);
// - vagas sem tipo informado (a Gupy nem sempre manda esse campo, e
//   descartar seria perder vaga boa por falta de dado).
export function matchesWorkplace(job: PrefilterJob, profile: PrefilterProfile): boolean {
  if (profile.workplacePref === "qualquer") return true;
  return (
    job.workplaceType === null ||
    job.workplaceType === "remoto" ||
    job.workplaceType === profile.workplacePref
  );
}

// Filtro barato, sem IA: só as vagas que passam aqui vão para a nota com IA.
export function passesPrefilter(job: PrefilterJob, profile: PrefilterProfile): boolean {
  return (
    !isSeniorTitle(job.title) &&
    matchesWorkplace(job, profile) &&
    mentionsProfile(job, profile)
  );
}
