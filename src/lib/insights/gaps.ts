import { SKILLS } from "@/config/skills";
import { isSeniorTitle } from "@/lib/matching/prefilter";
import { extractSkills, inferArea, normalizeText, type JobArea } from "./skills";

// Só o que a conta de lacunas precisa de cada vaga.
export type MarketJob = {
  title: string;
  skills: string[];
  isInternational: boolean;
};

export type SkillStat = {
  skill: string;
  count: number; // em quantas vagas aparece
  percent: number; // % do total de vagas (0–100, inteiro)
  percentNacional: number;
  percentInternacional: number;
  hasSkill: boolean;
};

export type SkillGaps = {
  totalJobs: number;
  nacionalJobs: number;
  internacionalJobs: number;
  skills: SkillStat[]; // da mais pedida para a menos pedida
  toStudy: SkillStat[]; // as 3 mais pedidas que você não tem
};

// Quais áreas de vaga olhar, a partir dos cargos do perfil ("frontend" → frontend).
// Quem quer front ou back também vê vagas fullstack, que pedem os dois.
// Se nenhum cargo indica uma área ("desenvolvedor"), devolve null = todas as áreas.
// A lista sai ordenada e sem repetição: ela vira a chave do cache.
export function areasForRoles(targetRoles: string[]): JobArea[] | null {
  const areas = new Set<JobArea>();
  for (const role of targetRoles) {
    const area = inferArea(role);
    if (area === "outra") continue;
    areas.add(area);
    if (area === "frontend" || area === "backend") areas.add("fullstack");
  }
  return areas.size > 0 ? [...areas].sort() : null;
}

// O perfil tem skills digitadas à mão ("reactjs", "Node"). As vagas usam o nome
// canônico do dicionário ("React", "Node.js"). Converte as do perfil para o canônico.
// Também aceita o nome exato do dicionário, porque algumas skills ("Go") só são
// procuradas pelos sinônimos no texto das vagas.
export function canonicalSkills(profileSkills: string[]): Set<string> {
  const result = new Set<string>();
  for (const skill of profileSkills) {
    for (const name of extractSkills(skill)) result.add(name);
    const exact = SKILLS.find((s) => normalizeText(s.name) === normalizeText(skill.trim()));
    if (exact) result.add(exact.name);
  }
  return result;
}

function percentOf(part: number, total: number): number {
  return total === 0 ? 0 : Math.round((part / total) * 100);
}

// Conta, sem IA, quais skills mais aparecem nas vagas e quais você não tem.
// Vagas sênior/pleno ficam de fora: o app é para estágio e júnior.
export function computeSkillGaps(allJobs: MarketJob[], profileSkills: string[]): SkillGaps {
  const jobs = allJobs.filter((job) => !isSeniorTitle(job.title));
  const mine = canonicalSkills(profileSkills);

  const counts = new Map<string, { total: number; nacional: number; internacional: number }>();
  for (const job of jobs) {
    // new Set: se a vaga repetir uma skill, ela conta uma vez só.
    for (const skill of new Set(job.skills)) {
      const c = counts.get(skill) ?? { total: 0, nacional: 0, internacional: 0 };
      c.total++;
      if (job.isInternational) c.internacional++;
      else c.nacional++;
      counts.set(skill, c);
    }
  }

  const internacionalJobs = jobs.filter((job) => job.isInternational).length;
  const nacionalJobs = jobs.length - internacionalJobs;

  const skills: SkillStat[] = [...counts.entries()]
    .map(([skill, c]) => ({
      skill,
      count: c.total,
      percent: percentOf(c.total, jobs.length),
      percentNacional: percentOf(c.nacional, nacionalJobs),
      percentInternacional: percentOf(c.internacional, internacionalJobs),
      hasSkill: mine.has(skill),
    }))
    // Mais pedida primeiro; empate em ordem alfabética, para o resultado ser estável.
    .sort((a, b) => b.count - a.count || a.skill.localeCompare(b.skill));

  return {
    totalJobs: jobs.length,
    nacionalJobs,
    internacionalJobs,
    skills,
    toStudy: skills.filter((s) => !s.hasSkill).slice(0, 3),
  };
}
