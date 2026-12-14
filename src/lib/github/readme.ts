import { z } from "zod";
import { HttpError, fetchJson } from "@/lib/sources/http";

// Leitura do README de um repositório público do GitHub (§12.4, RN-C1 e RN-C2).
// Usa a API oficial do GitHub (não é scraping): GET /repos/{owner}/{repo}/readme.

export const MAX_README_CHARS = 6000;

export type RepoRef = { owner: string; repo: string };

// Regras de nome do GitHub: dono só tem letras, números e hífen;
// repositório também aceita ponto e sublinhado.
const OWNER_REGEX = /^[A-Za-z0-9-]+$/;
const REPO_REGEX = /^[A-Za-z0-9._-]+$/;

// "https://github.com/ana/app" (também com ".git", barra final ou "/tree/main")
// → { owner: "ana", repo: "app" }. Qualquer outra coisa → null.
export function parseRepoUrl(url: string): RepoRef | null {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }
  // Só https e só github.com: bloqueia http://, javascript:, gitlab.com etc.
  if (parsed.protocol !== "https:" || parsed.hostname !== "github.com") return null;

  const [owner, rawRepo] = parsed.pathname.split("/").filter(Boolean);
  if (!owner || !rawRepo) return null;
  const repo = rawRepo.replace(/\.git$/, "");
  if (!OWNER_REGEX.test(owner) || !REPO_REGEX.test(repo) || repo === "." || repo === "..") {
    return null;
  }
  return { owner, repo };
}

// Resposta da API: o conteúdo vem em base64 (com quebras de linha a cada 60 caracteres).
const readmeResponseSchema = z.object({
  content: z.string(),
  encoding: z.literal("base64"),
});

export type ReadmeResult = { ok: true; text: string } | { ok: false; error: string };

export const README_NOT_FOUND_ERROR =
  "Repositório não encontrado ou privado. Confira o link ou apague-o para gerar só com a nota.";
export const README_RATE_LIMIT_ERROR =
  "O GitHub limitou as consultas por agora. Tente mais tarde ou apague o link para gerar só com a nota.";
export const README_GENERIC_ERROR =
  "Não consegui ler o README agora. Tente de novo ou apague o link para gerar só com a nota.";

// `getJson` existe para o teste trocar a rede por uma resposta pronta.
// O usuário está esperando: 1 retry e no máximo 2 s de espera (§12.5, RN-R6).
// Um 429 com Retry-After maior que isso falha na hora e mostra a mensagem de limite.
export async function fetchReadme(
  { owner, repo }: RepoRef,
  getJson: (url: string) => Promise<unknown> = (url) =>
    fetchJson(url, { timeoutMs: 8_000, retries: 1, baseDelayMs: 500, maxDelayMs: 2_000 }),
): Promise<ReadmeResult> {
  let data: unknown;
  try {
    data = await getJson(`https://api.github.com/repos/${owner}/${repo}/readme`);
  } catch (error) {
    if (error instanceof HttpError && error.status === 404) {
      return { ok: false, error: README_NOT_FOUND_ERROR };
    }
    // Sem token, o GitHub permite 60 consultas por hora por IP e responde 403 ou 429 depois disso.
    if (error instanceof HttpError && (error.status === 403 || error.status === 429)) {
      return { ok: false, error: README_RATE_LIMIT_ERROR };
    }
    console.error("[readme] erro ao buscar:", error);
    return { ok: false, error: README_GENERIC_ERROR };
  }

  const parsed = readmeResponseSchema.safeParse(data);
  if (!parsed.success) return { ok: false, error: README_GENERIC_ERROR };

  const text = Buffer.from(parsed.data.content, "base64").toString("utf8").trim();
  return { ok: true, text: text.slice(0, MAX_README_CHARS) };
}
