"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { matchRequests } from "@/lib/db/schema";
import { scoreJobsForUser } from "@/lib/matching/run";
import { getMyProfile } from "@/lib/profile/queries";

// Intervalo mínimo entre dois cliques em "Calcular notas agora".
const COOLDOWN_MS = 10 * 60 * 1000;
// Para de pedir notas novas antes do limite de 300 s da função na Vercel.
const TIME_BUDGET_MS = 240_000;

export type ScoreNowState = { message?: string; error?: string };

// Calcula na hora as notas que faltam para o usuário logado.
// O mesmo trabalho roda todo dia no cron; o botão serve para não esperar
// até o dia seguinte (por exemplo, logo depois do onboarding).
export async function scoreNow(): Promise<ScoreNowState> {
  const user = await requireUser();
  const profile = await getMyProfile();
  if (!profile) return { error: "Complete seu perfil primeiro." };
  if (profile.isDemo) return { error: DEMO_BLOCKED_ERROR };

  // Rate limit simples: guardamos quando foi o último pedido de cada usuário
  // numa tabela que só o servidor acessa (ver match_requests no schema).
  const [lastRequest] = await db
    .select()
    .from(matchRequests)
    .where(eq(matchRequests.userId, user.id));
  const last = lastRequest?.requestedAt.getTime() ?? 0;
  const waitMs = last + COOLDOWN_MS - Date.now();
  if (waitMs > 0) {
    const minutes = Math.ceil(waitMs / 60_000);
    return { error: `Aguarde ${minutes} min para calcular de novo.` };
  }
  const now = new Date();
  await db
    .insert(matchRequests)
    .values({ userId: user.id, requestedAt: now })
    .onConflictDoUpdate({ target: matchRequests.userId, set: { requestedAt: now } });

  try {
    const summary = await scoreJobsForUser(profile, {
      deadline: Date.now() + TIME_BUDGET_MS,
    });
    revalidatePath("/vagas");

    if (summary.prefiltered === 0) {
      return { message: "Nenhuma vaga nova compatível com o seu perfil por enquanto." };
    }
    const pending = summary.prefiltered - summary.scored - summary.failed;
    return {
      message:
        `${summary.scored} vaga(s) avaliada(s)` +
        (summary.failed > 0 ? `, ${summary.failed} com erro` : "") +
        (pending > 0 ? `. Faltam ${pending}: o cron diário continua daqui.` : "."),
    };
  } catch (error) {
    console.error("[match] falha no botão de calcular notas:", error);
    return { error: "Não consegui calcular as notas agora. Tente mais tarde." };
  }
}
