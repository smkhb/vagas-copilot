import { eq, ne, or } from "drizzle-orm";
import { jobs } from "@/lib/db/schema";

// Vagas que um usuário pode ver (§12.2, RN-M6): todas as que vieram da busca,
// mais as `manual` que ele mesmo adicionou.
//
// O RLS do banco diz a mesma coisa, mas o Drizzle conecta como dono do banco e
// ignora o RLS. Por isso toda query que lê `jobs` sem partir de uma tabela do
// usuário (job_matches, applications) precisa desta condição.
export function visibleJobsCondition(userId: string) {
  return or(ne(jobs.source, "manual"), eq(jobs.addedBy, userId));
}
