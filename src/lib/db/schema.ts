import { sql } from "drizzle-orm";
import {
  boolean,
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

export const seniorityEnum = pgEnum("seniority", ["estagio", "junior"]);

export const workplacePrefEnum = pgEnum("workplace_pref", [
  "remoto",
  "hibrido",
  "presencial",
  "qualquer",
]);

// Uma linha por usuário. O id é o mesmo do usuário do Supabase Auth (auth.users).
// Colunas das próximas fases (cv_analysis, is_demo...) entram em migrations futuras.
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
    locations: text("locations").array().notNull().default(sql`'{}'`),
    workplacePref: workplacePrefEnum("workplace_pref")
      .notNull()
      .default("qualquer"),
    cvText: text("cv_text"),
    cvPath: text("cv_path"),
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

export const jobSourceEnum = pgEnum("job_source", ["gupy", "greenhouse", "lever"]);

// Vagas vindas das fontes externas. São públicas: qualquer um pode ler,
// mas só o servidor (rota de cron, via Drizzle) escreve.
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
      using: sql`true`,
    }),
  ],
);

export type Job = typeof jobs.$inferSelect;
export type NewJob = typeof jobs.$inferInsert;
