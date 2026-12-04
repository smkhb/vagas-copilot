"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { extractCvText } from "@/lib/cv/extract";
import { clearMatchesForUser } from "@/lib/matching/run";
import { db } from "@/lib/db";
import { DEMO_BLOCKED_ERROR } from "@/lib/demo/blocked";
import { profiles } from "@/lib/db/schema";
import { cvFileSchema, profileFormSchema, splitList } from "@/lib/profile/schema";
import { getMyProfile } from "@/lib/profile/queries";
import { extractSkills } from "@/lib/insights/skills";
import { applyProfileForm, buildCvPreview } from "@/lib/skills/suggest";
import { createClient } from "@/lib/supabase/server";

type CvReadResult =
  | { ok: true; bytes: Uint8Array; cvText: string }
  | { ok: false; error: string };

// Valida o PDF e extrai o texto. Usado no envio do perfil e na prévia das skills.
async function readCvFile(input: FormDataEntryValue | null): Promise<CvReadResult> {
  const cv = cvFileSchema.safeParse(input);
  if (!cv.success) {
    return { ok: false, error: cv.error.issues[0]?.message ?? "Arquivo inválido" };
  }

  const bytes = new Uint8Array(await cv.data.arrayBuffer());
  let cvText: string;
  try {
    cvText = await extractCvText(bytes);
  } catch {
    return { ok: false, error: "Não consegui abrir esse PDF. Ele está corrompido ou protegido?" };
  }
  if (cvText.length < 50) {
    return {
      ok: false,
      error: "Não encontrei texto no PDF. Se ele for uma imagem escaneada, exporte uma versão com texto.",
    };
  }
  return { ok: true, bytes, cvText };
}

export type PreviewCvSkillsResult =
  | { ok: true; suggested: string[]; previouslyRemoved: string[]; foundCount: number }
  | { ok: false; error: string };

// Prévia das skills do CV (§12.1): lê o PDF escolhido e devolve as sugestões
// e as skills que eu tinha removido (voltam desmarcadas, RN-S4).
// Não grava nada (RN-S2): o PDF só é salvo quando o formulário é enviado.
export async function previewCvSkills(formData: FormData): Promise<PreviewCvSkillsResult> {
  await requireUser();
  const existing = await getMyProfile();
  if (existing?.isDemo) return { ok: false, error: DEMO_BLOCKED_ERROR };

  const cv = await readCvFile(formData.get("cv"));
  if (!cv.ok) return cv;

  const preview = buildCvPreview(
    cv.cvText,
    existing?.skills ?? [],
    existing?.skillsDismissed ?? [],
  );
  // foundCount separa "CV sem skills" (RN-S6) de "todas já estão no perfil".
  return { ok: true, ...preview, foundCount: extractSkills(cv.cvText).length };
}

// Sugestões do CV que o usuário desmarcou, enviadas num campo escondido.
const rejectedSkillsField = z.string().max(2000).transform(splitList);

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
    const cv = await readCvFile(cvInput);
    if (!cv.ok) return { error: cv.error, fieldErrors: { cv: [cv.error] } };
    const { bytes, cvText } = cv;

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

  // 4. Skills (§12.1): o que saiu do campo ou foi desmarcado vai para dismissed.
  const rejected = rejectedSkillsField.safeParse(formData.get("rejectedSkills") ?? "");
  const skillState = applyProfileForm(
    { skills: existing?.skills ?? [], dismissed: existing?.skillsDismissed ?? [] },
    parsed.data.skills,
    rejected.success ? rejected.data : [],
  );

  // 5. Cria ou atualiza o perfil ("upsert"). O id vem da sessão, não do formulário.
  const values = {
    ...parsed.data,
    skills: skillState.skills,
    skillsDismissed: skillState.dismissed,
    ...cvFields,
  };
  await db
    .insert(profiles)
    .values({ id: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.id, set: values });

  // 6. As notas das vagas foram calculadas com o perfil antigo: apaga para recalcular.
  if (existing) {
    await clearMatchesForUser(user.id);
  }

  redirect("/perfil");
}

