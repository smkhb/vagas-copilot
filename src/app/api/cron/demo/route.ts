import { NextResponse, type NextRequest } from "next/server";
import { isCronAuthorized } from "@/lib/cron-auth";
import { seedDemo } from "@/lib/demo/seed";

// Para de pedir notas à IA antes do limite de 300 s da função na Vercel.
const TIME_BUDGET_MS = 200_000;

// Cria (primeira vez) ou restaura (todo dia, pelo GitHub Actions) os dados do modo demo.
// Só funciona com o header "Authorization: Bearer <CRON_SECRET>".
export async function POST(request: NextRequest) {
  if (!isCronAuthorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  try {
    const summary = await seedDemo({ deadline: Date.now() + TIME_BUDGET_MS });
    return NextResponse.json({ ok: true, ...summary });
  } catch (error) {
    console.error("[demo] falha no seed:", error);
    return NextResponse.json({ ok: false, error: "Falha ao preparar o demo" }, { status: 500 });
  }
}
