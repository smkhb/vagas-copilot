import "server-only";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// Atenção: esta conexão usa o usuário dono do banco e por isso IGNORA o RLS.
// Toda consulta feita aqui precisa filtrar pelo id do usuário logado.
// `prepare: false` é exigido pelo pooler do Supabase em modo "transaction".
const client = postgres(process.env.DATABASE_URL!, { prepare: false });

export const db = drizzle(client, { schema });
