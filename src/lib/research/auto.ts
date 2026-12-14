import "server-only";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { countAiRequestsLastDay, logAiRequest } from "@/lib/ai/usage";
import { db } from "@/lib/db";
import { jobMatches, jobResearch, jobs, type Profile } from "@/lib/db/schema";
import { visibleJobsCondition } from "@/lib/jobs/visibility";
import { shouldAutoResearch } from "./auto-rules";
import { getMaxAutoResearchPerDay } from "./limits";
import { RESEARCH_MODEL, buildResearch } from "./research";

// CORE (§12.6). Gera a pesquisa no modo "vaga" se ainda não existir nenhuma.
// Roda dentro de after(), depois da resposta: ninguém espera por ela, então
// NUNCA lança erro (RN-A4). Qualquer falha só vai para o log.
export async function autoResearchIfMissing(profile: Profile, jobId: string): Promise<void> {
  try {
    if (profile.isDemo) return; // RN-A5: sai antes de qualquer consulta

    // Defesa em profundidade: quem chamou já checou a vaga, mas conferir de novo
    // aqui custa uma consulta e garante que nunca pesquisamos vaga de outra pessoa.
    const [job] = await db
      .select()
      .from(jobs)
      .where(and(eq(jobs.id, jobId), visibleJobsCondition(profile.id)));
    if (!job) return;

    const [existing] = await db
      .select({ id: jobResearch.id })
      .from(jobResearch)
      .where(and(eq(jobResearch.userId, profile.id), eq(jobResearch.jobId, job.id)));

    // RN-A5 e RN-A6: tudo conferido ANTES de gastar com IA.
    const run = shouldAutoResearch({
      isDemo: profile.isDemo,
      descriptionLength: job.description.trim().length,
      usedToday: await countAiRequestsLastDay(profile.id, "pesquisa_auto"),
      maxPerDay: getMaxAutoResearchPerDay(),
      hasResearch: Boolean(existing),
    });
    if (!run) return;

    const [match] = await db
      .select({ missingSkills: jobMatches.missingSkills })
      .from(jobMatches)
      .where(and(eq(jobMatches.jobId, job.id), eq(jobMatches.userId, profile.id)));

    // Registrado antes da IA: mesmo se der erro, a chamada custou.
    await logAiRequest(profile.id, "pesquisa_auto");
    const result = await buildResearch(profile, job, match ?? null, { mode: "vaga" });
    if (!result) {
      console.warn(`[pesquisa-auto] resposta inválida para "${job.title}"`);
      return;
    }

    // RN-A2: só insere se não existir. Se eu pesquisei na web enquanto a IA
    // rodava, o UNIQUE(user_id, job_id) faz este insert não fazer nada.
    await db
      .insert(jobResearch)
      .values({ userId: profile.id, jobId: job.id, mode: "vaga", result, model: RESEARCH_MODEL })
      .onConflictDoNothing({ target: [jobResearch.userId, jobResearch.jobId] });

    revalidatePath(`/vagas/${job.id}`);
  } catch (error) {
    console.error(`[pesquisa-auto] falha na vaga ${jobId}:`, error);
  }
}
