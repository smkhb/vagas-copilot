import { defineConfig } from "drizzle-kit";

// O drizzle-kit roda fora do Next, então carregamos o .env.local na mão.
process.loadEnvFile(".env.local");

export default defineConfig({
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL! },
  // Só gerenciamos o schema "public". As roles (authenticated, anon...) já
  // existem no Supabase, então o Drizzle não deve tentar criá-las.
  schemaFilter: ["public"],
  entities: { roles: { provider: "supabase" } },
});
