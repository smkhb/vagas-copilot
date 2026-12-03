import "server-only";
import { and, count, desc, eq, isNotNull } from "drizzle-orm";
import { authUsers } from "drizzle-orm/supabase";
import { generateCoverLetter } from "@/lib/applications/cover-letter";
import { db } from "@/lib/db";
import { applications, jobMatches, jobs, profiles, type Profile } from "@/lib/db/schema";
import { analyzeCv } from "@/lib/insights/cv-analysis";
import { recentJobCondition, scoreJobsForUser } from "@/lib/matching/run";
import {
  DEMO_APPLICATIONS,
  DEMO_CV_TEXT,
  DEMO_PROFILE,
  buildDemoApplications,
  type SavedLetter,
} from "./data";

export type DemoSeedSummary = {
  scored: number; // notas novas calculadas pela IA
  applications: number; // candidaturas recriadas
  lettersGenerated: number;
  cvAnalyzed: boolean;
};

// Cria ou restaura os dados do modo demo. Pode rodar quantas vezes quiser
// (é "idempotente"): roda uma vez para criar e depois todo dia, pelo cron, para
// desfazer o que os visitantes mudaram.
// A IA só é chamada para o que ainda não existe (notas, análise do CV, cartas),
// então depois da primeira vez o reset quase não custa nada.
export async function seedDemo({ deadline = Infinity } = {}): Promise<DemoSeedSummary> {
  const email = process.env.DEMO_EMAIL;
  if (!email) throw new Error("DEMO_EMAIL não configurado");

  // A conta demo é criada à mão no painel do Supabase; aqui só buscamos o id dela.
  const [user] = await db
    .select({ id: authUsers.id })
    .from(authUsers)
    .where(eq(authUsers.email, email));
  if (!user) throw new Error("Usuário demo não encontrado no Supabase Auth");

  // 1. Perfil: sempre volta aos dados fixos. A análise do CV é mantida.
  const values = {
    ...DEMO_PROFILE,
    targetRoles: [...DEMO_PROFILE.targetRoles],
    skills: [...DEMO_PROFILE.skills],
    locations: [...DEMO_PROFILE.locations],
    cvText: DEMO_CV_TEXT,
    cvPath: null,
    isDemo: true,
  };
  const [profile] = await db
    .insert(profiles)
    .values({ id: user.id, ...values })
    .onConflictDoUpdate({ target: profiles.id, set: values })
    .returning();

  // 2. Notas: só na primeira vez. Depois, o cron diário de match cuida das vagas novas.
  let scored = 0;
  const [{ total }] = await db
    .select({ total: count() })
    .from(jobMatches)
    .where(eq(jobMatches.userId, user.id));
  if (total === 0) {
    scored = (await scoreJobsForUser(profile, { deadline })).scored;
  }

  // 3. Análise do CV: só se ainda não existe.
  const cvAnalyzed = await ensureCvAnalysis(profile);

  // 4. Candidaturas: apaga as atuais e recria nas vagas com maior nota,
  //    guardando antes as cartas já geradas para reaproveitar.
  const topJobs = await db
    .select({ jobId: jobMatches.jobId })
    .from(jobMatches)
    .innerJoin(jobs, eq(jobs.id, jobMatches.jobId))
    .where(and(eq(jobMatches.userId, user.id), recentJobCondition))
    .orderBy(desc(jobMatches.score))
    .limit(DEMO_APPLICATIONS.length);

  const oldLetters = await db
    .select({
      jobId: applications.jobId,
      coverLetter: applications.coverLetter,
      fitSummary: applications.fitSummary,
      coverLetterGeneratedAt: applications.coverLetterGeneratedAt,
    })
    .from(applications)
    .where(and(eq(applications.userId, user.id), isNotNull(applications.coverLetter)));
  const savedLetters = new Map<string, SavedLetter>(
    oldLetters.map(({ jobId, ...letter }) => [jobId, { ...letter, coverLetter: letter.coverLetter! }]),
  );

  const { rows, needLetter } = buildDemoApplications(
    topJobs.map((j) => j.jobId),
    savedLetters,
    new Date(),
  );

  let lettersGenerated = 0;
  for (const jobId of needLetter) {
    const row = rows.find((r) => r.jobId === jobId)!;
    const letter = await generateDemoLetter(profile, jobId);
    if (!letter) continue; // sem carta: o card aparece mesmo assim
    row.coverLetter = letter.carta;
    row.fitSummary = letter.resumo;
    row.coverLetterGeneratedAt = new Date();
    lettersGenerated++;
  }

  // Apagar e inserir dentro de uma transação: ninguém vê o kanban vazio no meio.
  await db.transaction(async (tx) => {
    await tx.delete(applications).where(eq(applications.userId, user.id));
    if (rows.length > 0) {
      await tx.insert(applications).values(rows.map((row) => ({ userId: user.id, ...row })));
    }
  });

  return { scored, applications: rows.length, lettersGenerated, cvAnalyzed };
}

async function ensureCvAnalysis(profile: Profile): Promise<boolean> {
  if (profile.cvAnalysis || !profile.cvText) return false;
  const analysis = await analyzeCv(profile.cvText);
  if (!analysis) return false;
  await db
    .update(profiles)
    .set({ cvAnalysis: analysis, cvAnalyzedAt: new Date() })
    .where(eq(profiles.id, profile.id));
  return true;
}

async function generateDemoLetter(profile: Profile, jobId: string) {
  const [job] = await db.select().from(jobs).where(eq(jobs.id, jobId));
  const [match] = await db
    .select({ reasons: jobMatches.reasons, missingSkills: jobMatches.missingSkills })
    .from(jobMatches)
    .where(and(eq(jobMatches.userId, profile.id), eq(jobMatches.jobId, jobId)));
  if (!job) return null;
  try {
    return await generateCoverLetter(profile, job, match ?? null);
  } catch (error) {
    console.error("[demo] falha ao gerar carta:", error);
    return null;
  }
}
