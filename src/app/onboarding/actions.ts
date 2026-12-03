"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { extractCvText } from "@/lib/cv/extract";
import { clearMatchesForUser } from "@/lib/matching/run";
import { db } from "@/lib/db";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { profiles } from "@/lib/db/schema";
import { cvFileSchema, profileFormSchema } from "@/lib/profile/schema";
import { getMyProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";

export type SaveProfileState = {
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
};

// Recebe o formulário do onboarding, valida, guarda o PDF no Storage,
// extrai o texto do CV e salva tudo na tabela profiles.
export async function saveProfile(
  _prevState: SaveProfileState,
  formData: FormData,
): Promise<SaveProfileState> {
  // 1. Quem está salvando? (nunca confie só no fato de a página exigir login)
  const user = await requireUser();

  // 2. Valida os campos de texto.
  const parsed = profileFormSchema.safeParse({
    fullName: formData.get("fullName") ?? "",
    headline: formData.get("headline") ?? "",
    seniority: formData.get("seniority") ?? "",
    targetRoles: formData.get("targetRoles") ?? "",
    skills: formData.get("skills") ?? "",
    locations: formData.get("locations") ?? "",
    workplacePref: formData.get("workplacePref") ?? "",
  });
  if (!parsed.success) {
    return {
      error: "Confira os campos destacados.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  // 3. O CV é obrigatório no primeiro envio e opcional depois (para trocar).
  const existing = await getMyProfile();
  if (existing?.isDemo) return { error: DEMO_BLOCKED_ERROR };
  const cvInput = formData.get("cv");
  const hasNewCv = cvInput instanceof File && cvInput.size > 0;

  if (!hasNewCv && !existing?.cvText) {
    return { error: "Envie seu CV em PDF.", fieldErrors: { cv: ["Obrigatório"] } };
  }

  let cvFields:
    | { cvText: string; cvPath: string; cvAnalysis: null; cvAnalyzedAt: null }
    | undefined;

  if (hasNewCv) {
    const cv = cvFileSchema.safeParse(cvInput);
    if (!cv.success) {
      const message = cv.error.issues[0]?.message ?? "Arquivo inválido";
      return { error: message, fieldErrors: { cv: [message] } };
    }

    const bytes = new Uint8Array(await cv.data.arrayBuffer());

    let cvText: string;
    try {
      cvText = await extractCvText(bytes);
    } catch {
      return { error: "Não consegui abrir esse PDF. Ele está corrompido ou protegido?" };
    }
    if (cvText.length < 50) {
      return {
        error:
          "Não encontrei texto no PDF. Se ele for uma imagem escaneada, exporte uma versão com texto.",
      };
    }

    // Upload com o client do usuário: as policies do Storage garantem que
    // ele só consegue gravar dentro da própria pasta ({user_id}/...).
    const cvPath = `${user.id}/cv.pdf`;
    const supabase = await createClient();
    const { error: uploadError } = await supabase.storage
      .from("cvs")
      .upload(cvPath, bytes, { contentType: "application/pdf", upsert: true });
    if (uploadError) {
      return { error: "Falha ao enviar o CV. Tente de novo em instantes." };
    }

    // CV novo: a análise antiga era do CV anterior, então apagamos.
    cvFields = { cvText, cvPath, cvAnalysis: null, cvAnalyzedAt: null };
  }

  // 4. Cria ou atualiza o perfil ("upsert"). O id vem da sessão, não do formulário.
  const values = { ...parsed.data, ...cvFields };
  await db
    .insert(profiles)
    .values({ id: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.id, set: values });

  // 5. As notas das vagas foram calculadas com o perfil antigo: apaga para recalcular.
  if (existing) {
    await clearMatchesForUser(user.id);
  }

  redirect("/perfil");
}

