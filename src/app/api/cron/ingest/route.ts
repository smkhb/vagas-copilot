import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_QUERY, fetchFromSources, toJobRow } from "@/lib/ingest";
import { upsertJobs } from "@/lib/jobs/save";
import { createGreenhouseSource } from "@/lib/sources/greenhouse";
import { createGupySource } from "@/lib/sources/gupy";

// Chamada 1x por dia pelo GitHub Actions (.github/workflows/ingest.yml).
// Só funciona com o header "Authorization: Bearer <CRON_SECRET>".
export async function POST(request: NextRequest) {
  if (!isAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  const startedAt = Date.now();
  const results = await fetchFromSources(
    [createGupySource(), createGreenhouseSource()],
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

  const allOk = summary.every((s) => s.ok);
  return NextResponse.json(
    { ok: allOk, durationMs: Date.now() - startedAt, sources: summary },
    // 207 = "deu certo em parte". O workflow do GitHub confere o campo "ok".
    { status: allOk ? 200 : 207 },
  );
}

// Compara em tempo constante para não "vazar" o segredo pela demora da resposta.
function isAuthorized(header: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !header) return false;

  const expected = Buffer.from(`Bearer ${secret}`);
  const received = Buffer.from(header);
  return expected.length === received.length && timingSafeEqual(expected, received);
}
