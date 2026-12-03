"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { countAiRequestsLastDay, logAiRequest } from "@/lib/ai/usage";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { profiles } from "@/lib/db/schema";
import { analyzeCv, type CvAnalysis } from "@/lib/insights/cv-analysis";
import { getMyProfile } from "@/lib/profile/queries";

const MAX_CV_ANALYSES_PER_DAY = 5;

export type AnalyzeCvResult = { ok: true; analysis: CvAnalysis } | { ok: false; error: string };

// Analisa o CV do usuário logado com IA e salva o resultado no perfil.
// Não recebe nada do navegador: o CV vem do banco, pelo id da sessão.
export async function analyzeMyCv(): Promise<AnalyzeCvResult> {
  const user = await requireUser();
  const profile = await getMyProfile();
  if (!profile?.cvText) return { ok: false, error: "Envie seu CV primeiro." };
  if (profile.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };

  if ((await countAiRequestsLastDay(user.id, "cv_analysis")) >= MAX_CV_ANALYSES_PER_DAY) {
    return { ok: false, error: `Limite de ${MAX_CV_ANALYSES_PER_DAY} análises por dia atingido.` };
  }
  await logAiRequest(user.id, "cv_analysis");

  let analysis: CvAnalysis | null;
  try {
    analysis = await analyzeCv(profile.cvText);
  } catch (error) {
    console.error("[cv] erro ao analisar:", error);
    return { ok: false, error: "Não consegui analisar o CV agora. Tente de novo." };
  }
  if (!analysis) return { ok: false, error: "A IA devolveu uma resposta inválida. Tente de novo." };

  await db
    .update(profiles)
    .set({ cvAnalysis: analysis, cvAnalyzedAt: new Date() })
    .where(eq(profiles.id, user.id));

  revalidatePath("/perfil");
  return { ok: true, analysis };
}
