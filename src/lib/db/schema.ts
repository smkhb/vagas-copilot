import { sql } from "drizzle-orm";
import {
  pgEnum,
  pgPolicy,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { authenticatedRole, authUid, authUsers } from "drizzle-orm/supabase";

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
