import type Anthropic from "@anthropic-ai/sdk";
import type { ResearchSource } from "./schema";

type ContentBlock = Anthropic.Beta.BetaContentBlock;

const MAX_SOURCES = 15;

// Só links https viram fonte: a URL vai para um <a href> na tela, e um
// "javascript:..." ou "http://" não deve chegar lá (mesma regra da §12.2).
function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

// Junta as fontes de uma resposta com web search (§12.3, RN-P1). Elas aparecem
// em dois lugares: nos blocos de resultado da busca e nas citações do texto.
// Cada URL entra uma vez. Erro da ferramenta (content = objeto) não tem fontes.
export function extractSources(content: ContentBlock[]): ResearchSource[] {
  const found = new Map<string, string>(); // url → título

  function add(url: string, title: string | null) {
    if (!isHttpsUrl(url) || found.has(url)) return;
    found.set(url, title?.trim() || new URL(url).hostname);
  }

  for (const block of content) {
    if (block.type === "web_search_tool_result" && Array.isArray(block.content)) {
      for (const result of block.content) add(result.url, result.title);
    }
    if (block.type === "text") {
      for (const citation of block.citations ?? []) {
        if (citation.type === "web_search_result_location") add(citation.url, citation.title);
      }
    }
  }

  return [...found]
    .slice(0, MAX_SOURCES)
    .map(([url, title]) => ({ title, url }));
}
