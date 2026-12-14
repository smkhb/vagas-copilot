import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import {
  anonRole,
  authenticatedRole,
  authUid,
  authUsers,
} from "drizzle-orm/supabase";
import { STATUSES } from "@/lib/applications/status";
import type { CvAnalysis } from "@/lib/insights/cv-analysis";
import type { ResearchResult, ResearchSource } from "@/lib/research/schema";

export const seniorityEnum = pgEnum("seniority", ["estagio", "junior"]);

export const workplacePrefEnum = pgEnum("workplace_pref", [
  "remoto",
  "hibrido",
  "presencial",
  "qualquer",
]);

// Uma linha por usuário. O id é o mesmo do usuário do Supabase Auth (auth.users).
export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    fullName: text("full_name").notNull(),
    headline: text("headline"),
    seniority: seniorityEnum("seniority").notNull(),
    targetRoles: text("target_roles").array().notNull().default(sql`'{}'`),
    skills: text("skills").array().notNull().default(sql`'{}'`),
    // Skills que o usuário removeu: não voltam como sugestão do CV (§12.1).
    skillsDismissed: text("skills_dismissed").array().notNull().default(sql`'{}'`),
    locations: text("locations").array().notNull().default(sql`'{}'`),
    workplacePref: workplacePrefEnum("workplace_pref")
      .notNull()
      .default("qualquer"),
    cvText: text("cv_text"),
    cvPath: text("cv_path"),
    // Análise do CV pela IA (Fase 5). Fica null até o usuário pedir e volta a null
    // quando ele troca o CV, porque a análise antiga não vale mais.
    cvAnalysis: jsonb("cv_analysis").$type<CvAnalysis>(),
    cvAnalyzedAt: timestamp("cv_analyzed_at", { withTimezone: true }),
    // Perfil do modo demo (Fase 6): a IA e a edição do perfil ficam bloqueadas para ele.
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  // Row Level Security: cada usuário logado só enxerga e altera a própria linha.
  (table) => [
    pgPolicy("profiles: dono lê", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.id} = ${authUid}`,
    }),
    pgPolicy("profiles: dono cria", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${table.id} = ${authUid}`,
    }),
    pgPolicy("profiles: dono edita", {
      for: "update",
      to: authenticatedRole,
      using: sql`${table.id} = ${authUid}`,
      withCheck: sql`${table.id} = ${authUid}`,
    }),
  ],
);

export type Profile = typeof profiles.$inferSelect;

export const jobSourceEnum = pgEnum("job_source", [
  "gupy",
  "greenhouse",
  "lever",
  "manual", // vaga colada pelo usuário (§12.2)
]);

// Vagas vindas das fontes externas são públicas: qualquer um pode ler.
// Vagas `manual` só quem adicionou vê (§12.2, RN-M6). Quem escreve é o servidor, via Drizzle.
// ATENÇÃO: o Drizzle conecta como dono do banco e ignora RLS. Toda query que lê
// `jobs` precisa também de visibleJobsCondition (src/lib/jobs/visibility.ts).
export const jobs = pgTable(
  "jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    source: jobSourceEnum("source").notNull(),
    externalId: text("external_id").notNull(),
    title: text("title").notNull(),
    company: text("company").notNull(),
    location: text("location"),
    workplaceType: text("workplace_type"), // 'remoto' | 'hibrido' | 'presencial' | null
    description: text("description").notNull(),
    url: text("url").notNull(),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    skills: text("skills").array().notNull().default(sql`'{}'`),
    area: text("area").notNull(), // 'frontend' | 'backend' | 'fullstack' | 'dados' | 'mobile' | 'outra'
    isInternational: boolean("is_international").notNull().default(false),
    contentHash: text("content_hash").notNull(),
    // Quem adicionou à mão (§12.2). null = veio da busca. A ingestão nunca sobrescreve (RN-M8).
    addedBy: uuid("added_by").references(() => profiles.id, { onDelete: "set null" }),
    // Última vez que o conteúdo da vaga mudou (ou foi inserida).
    fetchedAt: timestamp("fetched_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // A mesma vaga nunca entra duas vezes: é a chave usada no upsert.
    unique("jobs_source_external_id_unique").on(table.source, table.externalId),
    pgPolicy("jobs: leitura pública", {
      for: "select",
      to: [anonRole, authenticatedRole],
      // ::text porque o migrator roda tudo numa transação, e o Postgres não deixa
      // usar um valor de enum criado na mesma transação (migration 0012).
      using: sql`${table.source}::text <> 'manual' or ${table.addedBy} = ${authUid}`,
    }),
    pgPolicy("jobs: usuário cria vaga manual", {
      for: "insert",
      to: authenticatedRole,
      withCheck: sql`${table.source}::text = 'manual' and ${table.addedBy} = ${authUid}`,
    }),
  ],
);

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;

// Nota que a IA deu para uma vaga, para um usuário. Cada par (usuário, vaga)
// tem no máximo uma nota. Só o servidor grava (rota de cron / action, via Drizzle);
// pelo Supabase, o usuário só consegue ler as próprias notas.
export const jobMatches = pgTable(
  "job_matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    score: integer("score").notNull(), // 0–100
    reasons: jsonb("reasons").$type<string[]>().notNull(),
    missingSkills: text("missing_skills").array().notNull().default(sql`'{}'`),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    unique("job_matches_user_id_job_id_unique").on(table.userId, table.jobId),
    // A lista de /vagas busca "as notas deste usuário, da maior para a menor".
    index("job_matches_user_id_score_idx").on(table.userId, table.score),
    pgPolicy("job_matches: dono lê", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = ${authUid}`,
    }),
  ],
);

export type JobMatch = typeof jobMatches.$inferSelect;
export type NewJobMatch = typeof jobMatches.$inferInsert;

// Rate limit do botão "Calcular notas agora": quando cada usuário pediu por último.
// Fica numa tabela separada (e não em profiles) porque o dono pode editar o
// próprio perfil pelo Supabase e assim conseguiria zerar o limite.
// RLS ligado e SEM nenhuma policy = ninguém acessa pelo Supabase;
// só o servidor, via Drizzle (que usa o usuário dono do banco).
export const matchRequests = pgTable("match_requests", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  requestedAt: timestamp("requested_at", { withTimezone: true }).notNull(),
}).enableRLS();

export const applicationStatusEnum = pgEnum("application_status", STATUSES);

// Candidaturas: as vagas que o usuário salvou e o andamento de cada uma (kanban).
// Igual a job_matches: pelo Supabase o dono só LÊ; toda escrita passa pelas
// server actions (Drizzle), que conferem o usuário logado.
export const applications = pgTable(
  "applications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    status: applicationStatusEnum("status").notNull().default("salva"),
    appliedAt: timestamp("applied_at", { withTimezone: true }),
    // "Por que eu encaixo nesta vaga" (tópicos gerados junto com a carta).
    fitSummary: jsonb("fit_summary").$type<string[]>(),
    coverLetter: text("cover_letter"),
    // Quando a IA gerou a carta pela última vez (usado no limite diário).
    coverLetterGeneratedAt: timestamp("cover_letter_generated_at", { withTimezone: true }),
    // CV reescrito para esta vaga (§12.4). Gerar de novo substitui (sem histórico).
    tailoredCv: text("tailored_cv"),
    tailoredCvGeneratedAt: timestamp("tailored_cv_generated_at", { withTimezone: true }),
    // Link do projeto usado no CV (opcional). Só https, validado na action.
    projectUrl: text("project_url"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    // Uma candidatura por vaga para cada usuário.
    unique("applications_user_id_job_id_unique").on(table.userId, table.jobId),
    pgPolicy("applications: dono lê", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = ${authUid}`,
    }),
  ],
);

export type Application = typeof applications.$inferSelect;

// Pesquisa da vaga e dica de projeto (§12.3). Uma por usuário e vaga:
// refazer a pesquisa substitui a anterior (upsert no UNIQUE abaixo, RN-P6).
// É privada (RN-P5): a policy só deixa o dono ler; a escrita é só pelo servidor.
// "vaga" (§12.6): gerada só a partir da descrição da vaga, sem dados externos.
export const researchModeEnum = pgEnum("research_mode", ["web", "colado", "vaga"]);

export const jobResearch = pgTable(
  "job_research",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    jobId: uuid("job_id")
      .notNull()
      .references(() => jobs.id, { onDelete: "cascade" }),
    mode: researchModeEnum("mode").notNull(),
    result: jsonb("result").$type<ResearchResult>().notNull(),
    // Fontes da busca web (título + URL). Vazio nos modos "colado" e "vaga".
    sources: jsonb("sources").$type<ResearchSource[]>().notNull().default(sql`'[]'::jsonb`),
    model: text("model").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    unique("job_research_user_id_job_id_unique").on(table.userId, table.jobId),
    pgPolicy("job_research: dono lê", {
      for: "select",
      to: authenticatedRole,
      using: sql`${table.userId} = ${authUid}`,
    }),
  ],
);

export type JobResearch = typeof jobResearch.$inferSelect;

// Log das chamadas de IA feitas sob demanda (hoje: geração de carta).
// Serve para o limite diário: contamos quantas linhas o usuário tem nas últimas 24 h.
// Igual a match_requests: RLS ligado e sem policy = só o servidor acessa.
export const aiRequests = pgTable(
  "ai_requests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(), // 'carta'
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [index("ai_requests_user_id_created_at_idx").on(table.userId, table.createdAt)],
).enableRLS();

// Token pessoal do servidor MCP (Fase 7): um por usuário. Gerar de novo substitui o antigo.
// Guardamos só o hash SHA-256: se o banco vazar, ninguém consegue usar os tokens.
// Igual a match_requests: RLS ligado e sem policy = só o servidor acessa.
export const mcpTokens = pgTable("mcp_tokens", {
  userId: uuid("user_id")
    .primaryKey()
    .references(() => authUsers.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
}).enableRLS();

export type McpToken = typeof mcpTokens.$inferSelect;
