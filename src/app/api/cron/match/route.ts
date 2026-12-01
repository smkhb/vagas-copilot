import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { db } from "@/lib/db";
import { profiles } from "@/lib/db/schema";
import { scoreJobsForUser } from "@/lib/matching/run";

// A função pode rodar por até 300 s na Vercel. Paramos de pedir notas novas
// um pouco antes, para dar tempo de responder.
const TIME_BUDGET_MS = 240_000;

// Chamada pelo GitHub Actions logo depois da ingestão (.github/workflows/ingest.yml).
// Para cada usuário, dá nota às vagas novas que passam no pré-filtro.
export async function POST(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const startedAt = Date.now();
  const deadline = startedAt + TIME_BUDGET_MS;
  const allProfiles = await db.select().from(profiles);

  const users = [];
  for (const profile of allProfiles) {
    try {
      const summary = await scoreJobsForUser(profile, { deadline });
      users.push({ ok: true, ...summary });
    } catch (error) {
      // Falha com um usuário não impede os outros.
      console.error("[match] falha ao processar usuário:", error);
      users.push({ ok: false });
    }
  }

  const allOk = users.every((u) => u.ok);
  // Sem ids nem nomes na resposta: ela aparece no log público do GitHub Actions.
  return NextResponse.json(
    { ok: allOk, durationMs: Date.now() - startedAt, users },
    { status: allOk ? 200 : 207 },
  );
}
