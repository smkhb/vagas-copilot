"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { countAiRequestsLastDay, logAiRequest } from "@/lib/ai/usage";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { profiles } from "@/lib/db/schema";
import { analyzeCv, type CvAnalysis } from "@/lib/insights/cv-analysis";
import { clearMatchesForUser } from "@/lib/matching/run";
import { createTokenForUser, revokeTokenForUser } from "@/lib/mcp/tokens";
import { getMyProfile } from "@/lib/profile/queries";
import {
  addSkill,
  confirmSkills,
  removeSkill,
  type SkillState,
} from "@/lib/skills/suggest";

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

export type GenerateMcpTokenResult = { ok: true; token: string } | { ok: false; error: string };

// Gera (ou troca) o token pessoal do MCP do usuário logado.
// O token volta em texto puro só nesta resposta; o banco guarda só o hash.
export async function generateMcpToken(): Promise<GenerateMcpTokenResult> {
  const user = await requireUser();
  const profile = await getMyProfile();
  if (!profile) return { ok: false, error: "Preencha o perfil primeiro." };
  if (profile.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };

  const token = await createTokenForUser(user.id);
  revalidatePath("/perfil");
  return { ok: true, token };
}

export async function revokeMcpToken(): Promise<{ ok: boolean }> {
  const user = await requireUser();
  await revokeTokenForUser(user.id);
  revalidatePath("/perfil");
  return { ok: true };
}

// ---- Skills (§12.1) ----

const skillName = z.string().trim().min(1, "Informe a skill").max(50, "Nome muito longo");
const skillList = z.array(skillName).max(100);

export type SkillActionResult = { ok: true } | { ok: false; error: string };

// Aplica uma mudança no estado de skills do usuário logado e salva.
// O id vem sempre da sessão; o navegador só manda os nomes das skills.
async function updateMySkills(
  change: (state: SkillState) => SkillState,
): Promise<SkillActionResult> {
  const user = await requireUser();
  const profile = await getMyProfile();
  if (!profile) return { ok: false, error: "Preencha o perfil primeiro." };
  if (profile.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };

  const next = change({ skills: profile.skills, dismissed: profile.skillsDismissed });
  if (next.skills.length === 0) {
    return { ok: false, error: "O perfil precisa de pelo menos uma skill." };
  }

  await db
    .update(profiles)
    .set({ skills: next.skills, skillsDismissed: next.dismissed })
    .where(eq(profiles.id, user.id));

  // As notas foram dadas com as skills antigas: apaga para recalcular.
  const skillsChanged = next.skills.join("|") !== profile.skills.join("|");
  if (skillsChanged) await clearMatchesForUser(user.id);

  revalidatePath("/perfil");
  return { ok: true };
}

// Confirma as sugestões do CV: marcadas entram, desmarcadas vão para dismissed.
export async function confirmSuggestedSkills(
  accepted: string[],
  rejected: string[],
): Promise<SkillActionResult> {
  const input = z.object({ accepted: skillList, rejected: skillList }).safeParse({
    accepted,
    rejected,
  });
  if (!input.success) return { ok: false, error: "Lista de skills inválida." };
  return updateMySkills((state) =>
    confirmSkills(state, input.data.accepted, input.data.rejected),
  );
}

export async function addSkillManually(skill: string): Promise<SkillActionResult> {
  const input = skillName.safeParse(skill);
  if (!input.success) return { ok: false, error: input.error.issues[0].message };
  return updateMySkills((state) => addSkill(state, input.data));
}

export async function removeSkillFromProfile(skill: string): Promise<SkillActionResult> {
  const input = skillName.safeParse(skill);
  if (!input.success) return { ok: false, error: "Skill inválida." };
  return updateMySkills((state) => removeSkill(state, input.data));
}
