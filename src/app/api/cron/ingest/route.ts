import { revalidateTag } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { DEFAULT_QUERY, fetchFromSources, toJobRow } from "@/lib/ingest";
import { MARKET_CACHE_TAG } from "@/lib/insights/queries";
import { upsertJobs } from "@/lib/jobs/save";
import { createGreenhouseSource } from "@/lib/sources/greenhouse";
import { createGupySource } from "@/lib/sources/gupy";

// A função da Vercel tem 300 s. Depois de 240 s, o retry das fontes para de esperar (§12.5).
const TIME_BUDGET_MS = 240_000;

// Chamada 1x por dia pelo GitHub Actions (.github/workflows/ingest.yml).
// Só funciona com o header "Authorization: Bearer <CRON_SECRET>".
export async function POST(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const startedAt = Date.now();
  const deadline = startedAt + TIME_BUDGET_MS;
  const results = await fetchFromSources(
    [createGupySource({ deadline }), createGreenhouseSource({ deadline })],
    DEFAULT_QUERY,
  );

  const summary = [];
  for (const result of results) {
    if (!result.ok) {
      summary.push({ source: result.source, ok: false, error: result.error });
      continue;
    }
    try {
      const saved = await upsertJobs(result.jobs.map(toJobRow));
      summary.push({ source: result.source, ok: true, fetched: result.jobs.length, saved });
    } catch (error) {
      console.error(`[ingest] falha ao salvar ${result.source}:`, error);
      summary.push({ source: result.source, ok: false, error: "Falha ao salvar no banco" });
    }
  }

  // Chegaram vagas novas: o cache do /mercado fica velho. "max" = a próxima visita
  // ainda vê o resultado antigo enquanto o novo é calculado em segundo plano.
  revalidateTag(MARKET_CACHE_TAG, "max");

  const allOk = summary.every((s) => s.ok);
  return NextResponse.json(
    { ok: allOk, durationMs: Date.now() - startedAt, sources: summary },
    // 207 = "deu certo em parte". O workflow do GitHub confere o campo "ok".
    { status: allOk ? 200 : 207 },
  );
}
