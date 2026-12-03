import type { ApplicationStatus } from "@/lib/applications/status";

// Perfil fictício do modo demo. Pessoa e CV inventados, só para mostrar o app.
export const DEMO_PROFILE = {
  fullName: "Alex Demo",
  headline: "Dev front-end júnior (perfil fictício)",
  seniority: "junior",
  targetRoles: ["frontend", "desenvolvedor"],
  skills: ["JavaScript", "TypeScript", "React", "Next.js", "Tailwind", "HTML", "CSS", "Git", "Node.js"],
  locations: ["São Paulo"],
  workplacePref: "remoto",
} as const;

// CV de exemplo, de propósito com trechos vagos: assim a análise do CV tem o que sugerir.
export const DEMO_CV_TEXT = `Alex Demo
Desenvolvedor Front-end Júnior — São Paulo, SP
github.com/alex-demo (perfil fictício)

RESUMO
Desenvolvedor front-end em início de carreira, com foco em React e TypeScript.
Gosto de construir interfaces acessíveis e de aprender coisas novas.

EXPERIÊNCIA
Estágio em Desenvolvimento Web — Loja Exemplo (fictícia) — 2025 a 2026
- Participei do desenvolvimento do site da empresa.
- Ajudei a corrigir bugs e a criar novas telas em React.
- Trabalhei com a equipe de design para melhorar a experiência do usuário.

PROJETOS
Controle de Gastos — React, TypeScript, Tailwind, localStorage
- Aplicativo para organizar gastos pessoais por categoria, com gráficos.
Clone de Lista de Tarefas — Next.js, Node.js, PostgreSQL
- Lista de tarefas com login e banco de dados.

FORMAÇÃO
Análise e Desenvolvimento de Sistemas — Faculdade Exemplo — 2024 a 2026

TECNOLOGIAS
JavaScript, TypeScript, React, Next.js, Tailwind, HTML, CSS, Node.js, Git, PostgreSQL

IDIOMAS
Inglês intermediário (leitura técnica)`;

// Como as candidaturas do demo ficam depois de cada reset: uma por coluna do kanban
// (menos "oferta", para deixar espaço para o visitante arrastar).
// withLetter = essa candidatura mostra uma carta pronta.
export type DemoApplicationPlan = {
  status: ApplicationStatus;
  daysAgo: number | null; // há quantos dias "aplicou" (null = ainda não aplicou)
  notes: string | null;
  withLetter: boolean;
};

export const DEMO_APPLICATIONS: DemoApplicationPlan[] = [
  { status: "salva", daysAgo: null, notes: null, withLetter: true },
  { status: "salva", daysAgo: null, notes: "Ver se aceitam inglês intermediário.", withLetter: false },
  { status: "aplicada", daysAgo: 3, notes: "Enviei a carta gerada aqui.", withLetter: true },
  { status: "entrevista", daysAgo: 9, notes: "Entrevista técnica na próxima semana.", withLetter: false },
  { status: "rejeitada", daysAgo: 20, notes: "Pediram 2 anos de experiência.", withLetter: false },
];

export type SavedLetter = {
  coverLetter: string;
  fitSummary: string[] | null;
  coverLetterGeneratedAt: Date | null;
};

export type DemoApplicationRow = {
  jobId: string;
  status: ApplicationStatus;
  appliedAt: Date | null;
  notes: string | null;
  coverLetter: string | null;
  fitSummary: string[] | null;
  coverLetterGeneratedAt: Date | null;
};

// Monta as linhas de applications do demo a partir das vagas com maior nota.
// Reaproveita cartas já geradas para a mesma vaga (savedLetters), para não chamar a IA
// de novo a cada reset. Devolve também quais vagas ainda precisam de carta.
export function buildDemoApplications(
  topJobIds: string[],
  savedLetters: Map<string, SavedLetter>,
  now: Date,
): { rows: DemoApplicationRow[]; needLetter: string[] } {
  const rows: DemoApplicationRow[] = [];
  const needLetter: string[] = [];

  DEMO_APPLICATIONS.forEach((plan, i) => {
    const jobId = topJobIds[i];
    if (!jobId) return; // menos vagas com nota do que o plano: fica com menos cards

    const saved = plan.withLetter ? savedLetters.get(jobId) : undefined;
    if (plan.withLetter && !saved) needLetter.push(jobId);

    rows.push({
      jobId,
      status: plan.status,
      appliedAt:
        plan.daysAgo === null ? null : new Date(now.getTime() - plan.daysAgo * 24 * 60 * 60 * 1000),
      notes: plan.notes,
      coverLetter: saved?.coverLetter ?? null,
      fitSummary: saved?.fitSummary ?? null,
      coverLetterGeneratedAt: saved?.coverLetterGeneratedAt ?? null,
    });
  });

  return { rows, needLetter };
}
