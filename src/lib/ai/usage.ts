import "server-only";
import { and, count, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { aiRequests } from "@/lib/db/schema";

// Tipos de chamada à IA registrados em ai_requests (cada um tem seu limite diário).
export type AiRequestKind =
  | "carta"
  | "cv_analysis"
  | "manual_add" // vaga adicionada à mão (§12.2, RN-M11)
  | "manual_extract" // extração da IA do texto colado (§12.2)
  | "pesquisa_web" // pesquisa da vaga com busca na web (§12.3, RN-P7)
  | "pesquisa_colada" // pesquisa da vaga com texto colado (§12.3, RN-P7)
  | "pesquisa_auto" // pesquisa a partir da descrição da vaga (§12.6, RN-A6)
  | "cv_vaga"; // CV reescrito para uma vaga (§12.4, RN-C8)

// Quantas chamadas desse tipo o usuário fez nas últimas 24 h.
export async function countAiRequestsLastDay(userId: string, kind: AiRequestKind): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [usage] = await db
    .select({ total: count() })
    .from(aiRequests)
    .where(
      and(eq(aiRequests.userId, userId), eq(aiRequests.kind, kind), gte(aiRequests.createdAt, since)),
    );
  return usage?.total ?? 0;
}

// Registra a chamada. Fazemos isso ANTES de chamar a IA: mesmo se der erro, ela custou.
export async function logAiRequest(userId: string, kind: AiRequestKind): Promise<void> {
  await db.insert(aiRequests).values({ userId, kind });
}
