import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";
import {
  SCORE_SYSTEM_PROMPT,
  buildScoreUserPrompt,
  type ScorePromptJob,
  type ScorePromptProfile,
} from "./prompts";

// Haiku: o modelo mais barato, suficiente para dar uma nota (ver SPEC §4).
export const SCORE_MODEL = "claude-haiku-5-5";

// Formato obrigatório da resposta da IA. Serve para duas coisas:
// 1. vai para a API como "structured output", então o modelo já responde neste formato;
// 2. validamos de novo aqui, porque nunca confiamos cegamente na saída da IA.
export const scoreResultSchema = z.object({
  score: z.number().int().min(0).max(100),
  reasons: z.array(z.string().trim().min(1).max(300)).length(3),
  missing_skills: z.array(z.string().trim().min(1).max(60)).max(10),
});

export type ScoreResult = z.infer<typeof scoreResultSchema>;

// Texto da IA → objeto validado, ou null se não for um JSON no formato certo.
export function parseScoreResponse(text: string): ScoreResult | null {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = scoreResultSchema.safeParse(json);
  return parsed.success ? parsed.data : null;
}

// O client é criado só na primeira chamada, para que importar este arquivo
// (nos testes, por exemplo) não exija ANTHROPIC_API_KEY.
let client: Anthropic | undefined;
function getClient(): Anthropic {
  // O SDK já repete sozinho erros temporários (429, 5xx) até 2 vezes.
  client ??= new Anthropic({ timeout: 60_000 });
  return client;
}

// Uma chamada à IA. Devolve o texto da resposta, ou null se ela não respondeu
// normalmente (recusou, foi cortada…).
async function requestScore(profile: ScorePromptProfile, job: ScorePromptJob) {
  const response = await getClient().messages.create({
    model: SCORE_MODEL,
    max_tokens: 4000,
    // "low": é uma tarefa simples, não precisa de muito raciocínio (e sai mais barato).
    output_config: { effort: "low", format: zodOutputFormat(scoreResultSchema) },
    system: SCORE_SYSTEM_PROMPT,
    messages: [{ role: "user", content: buildScoreUserPrompt(profile, job) }],
  });

  if (response.stop_reason !== "end_turn") {
    console.warn(`[score] resposta incompleta: stop_reason=${response.stop_reason}`);
    return null;
  }
  const textBlock = response.content.find((block) => block.type === "text");
  return textBlock?.text ?? null;
}

// Dá a nota de uma vaga para um perfil. Se a resposta vier inválida, tenta
// mais 1 vez; se falhar de novo, devolve null e quem chamou pula a vaga.
// Erros de rede/API (depois das tentativas do SDK) sobem como exceção.
export async function scoreJob(
  profile: ScorePromptProfile,
  job: ScorePromptJob,
): Promise<ScoreResult | null> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const text = await requestScore(profile, job);
    const result = text === null ? null : parseScoreResponse(text);
    if (result) return result;
    console.warn(`[score] resposta inválida (tentativa ${attempt}) para "${job.title}"`);
  }
  return null;
}
