import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { getAnthropicClient } from "@/lib/ai/client";
import {
  RESEARCH_SYSTEM_PROMPT,
  SEARCH_SYSTEM_PROMPT,
  buildResearchPrompt,
  buildSearchPrompt,
  type CompanyData,
  type ResearchJob,
  type ResearchMatch,
  type ResearchProfile,
} from "./prompts";
import { parseResearchResponse, researchResultSchema, type ResearchResult, type ResearchSource } from "./schema";
import { extractSources } from "./sources";

// Sonnet nas duas etapas: roda uma vez por clique, e a dica precisa de capricho.
export const RESEARCH_MODEL = "claude-sonnet-5-5";

// Máximo de buscas por pesquisa (RN-P1). Cada busca custa US$0,01 + tokens.
export const MAX_SEARCHES = 5;

// Com ferramentas que rodam no servidor da Anthropic, uma resposta longa pode
// voltar com stop_reason "pause_turn": aí reenviamos para ela continuar.
const MAX_CONTINUATIONS = 2;

export type WebSearchNotes = { notes: string; sources: ResearchSource[] };

// Etapa 1 (só no modo web): a IA busca na web e escreve notas sobre a empresa.
// Nosso servidor não abre nenhuma página (RN-P1): quem busca é a API.
// Devolve null se a busca não terminar ou não achar nenhuma fonte (RN-P9).
export async function searchCompany(job: ResearchJob): Promise<WebSearchNotes | null> {
  const messages: Anthropic.Beta.BetaMessageParam[] = [
    { role: "user", content: buildSearchPrompt(job) },
  ];
  const content: Anthropic.Beta.BetaContentBlock[] = [];

  for (let turn = 0; turn <= MAX_CONTINUATIONS; turn++) {
    const response = await getAnthropicClient().beta.messages.create({
      model: RESEARCH_MODEL,
      max_tokens: 8000,
      output_config: { effort: "medium" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      system: SEARCH_SYSTEM_PROMPT,
      tools: [{ type: "web_search_20260318", name: "web_search", max_uses: MAX_SEARCHES }],
      messages,
    });
    content.push(...response.content);

    if (response.stop_reason === "end_turn") break;
    if (response.stop_reason !== "pause_turn") {
      console.warn(`[pesquisa] busca incompleta: stop_reason=${response.stop_reason}`);
      return null;
    }
    // Continua de onde parou: a resposta parcial volta como mensagem do assistente.
    messages.push({ role: "assistant", content: response.content });
  }

  const notes = content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("")
    .trim();
  const sources = extractSources(content);
  if (!notes || sources.length === 0) return null;
  return { notes, sources };
}

// Uma chamada da etapa 2. Devolve o texto, ou null se ela não terminou normalmente.
async function requestResearch(prompt: string): Promise<string | null> {
  const response = await getAnthropicClient().beta.messages.create({
    model: RESEARCH_MODEL,
    max_tokens: 8000,
    output_config: { effort: "medium", format: zodOutputFormat(researchResultSchema) },
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: RESEARCH_SYSTEM_PROMPT,
    messages: [{ role: "user", content: prompt }],
  });

  if (response.stop_reason !== "end_turn") {
    console.warn(`[pesquisa] resposta incompleta: stop_reason=${response.stop_reason}`);
    return null;
  }
  const textBlock = response.content.find((block) => block.type === "text");
  return textBlock?.text ?? null;
}

// Etapa 2 (os dois modos): resumo da empresa e da vaga + dica de projeto.
// Resposta inválida → tenta mais 1 vez → null (RN-P3). Erros de rede/API sobem.
export async function buildResearch(
  profile: ResearchProfile,
  job: ResearchJob,
  match: ResearchMatch,
  company: CompanyData,
): Promise<ResearchResult | null> {
  const prompt = buildResearchPrompt(profile, job, match, company);
  for (let attempt = 1; attempt <= 2; attempt++) {
    const text = await requestResearch(prompt);
    const result = text === null ? null : parseResearchResponse(text);
    if (result) return result;
    console.warn(`[pesquisa] resposta inválida (tentativa ${attempt}) para "${job.title}"`);
  }
  return null;
}
