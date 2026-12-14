export const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

// Status em que vale a pena tentar de novo (§12.5, RN-R1): o servidor está
// sobrecarregado, limitou a taxa (429) ou falhou de forma temporária.
// Os demais 4xx (400, 401, 403, 404…) e o 501 não mudam se repetirmos.
export const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

type FetchJsonOptions = {
  timeoutMs?: number; // desiste de cada tentativa depois desse tempo
  retries?: number; // quantas tentativas extras, além da primeira
  baseDelayMs?: number; // base do backoff exponencial
  maxDelayMs?: number; // teto de uma espera (e do Retry-After aceito)
  deadline?: number; // timestamp (ms): não dorme se a espera passar dele
  // Injetáveis para o teste não esperar de verdade nem depender do acaso:
  sleep?: (ms: number) => Promise<void>;
  random?: () => number;
  now?: () => number;
};

// GET que devolve JSON, com timeout e retry com backoff exponencial (§12.5).
export async function fetchJson(url: string, options: FetchJsonOptions = {}): Promise<unknown> {
  const {
    timeoutMs = 10_000,
    retries = 2,
    baseDelayMs = 1_000,
    maxDelayMs = 15_000,
    deadline = Infinity,
    sleep: wait = sleep,
    random = Math.random,
    now = Date.now,
  } = options;

  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        const retryAfterMs = parseRetryAfter(response.headers.get("retry-after"), now());
        throw new HttpError(response.status, url, retryAfterMs ?? undefined);
      }
      return await response.json();
    } catch (error) {
      if (!isRetryable(error) || attempt >= retries) throw error;

      // O servidor disse quanto esperar? Então vale o que ele pediu (RN-R3).
      const retryAfterMs = error instanceof HttpError ? error.retryAfterMs : undefined;
      const delay = retryAfterMs ?? backoffDelay(attempt, baseDelayMs, maxDelayMs, random);

      // Esperar mais que o teto (ou além do deadline) estouraria o tempo da rota:
      // melhor desistir agora e deixar quem chamou decidir (RN-R3 e RN-R4).
      if (delay > maxDelayMs || now() + delay > deadline) throw error;
      await wait(delay);
    }
  }
}

// Erro HTTP repetível, timeout ou falha de rede. Erros que não são HttpError
// (TimeoutError, "fetch failed") não têm status: tentamos de novo.
function isRetryable(error: unknown): boolean {
  if (error instanceof HttpError) return RETRYABLE_STATUS.has(error.status);
  return true;
}

// Backoff exponencial com "full jitter" (RN-R2): o teto dobra a cada tentativa
// (1 s, 2 s, 4 s…, até maxDelayMs) e a espera é sorteada entre 0 e esse teto.
// O sorteio espalha as novas tentativas, para não chegarem todas juntas.
export function backoffDelay(
  attempt: number,
  baseDelayMs: number,
  maxDelayMs: number,
  random: () => number = Math.random,
): number {
  const cap = Math.min(maxDelayMs, baseDelayMs * 2 ** attempt);
  return Math.floor(random() * cap);
}

// Header Retry-After → milissegundos de espera (RN-R3). Pode vir em segundos
// ("120") ou como data HTTP ("Wed, 21 Oct 2026 07:28:00 GMT").
// Valor inválido ou ausente → null; data no passado → 0.
export function parseRetryAfter(header: string | null, now: number = Date.now()): number | null {
  if (header === null) return null;
  const value = header.trim();

  if (/^\d+$/.test(value)) return Number(value) * 1000;

  // Data HTTP sempre termina em "GMT". Sem essa checagem, o Date.parse
  // aceitaria textos como "1.5" como se fossem datas.
  if (!value.endsWith("GMT")) return null;
  const date = Date.parse(value);
  if (Number.isNaN(date)) return null;
  return Math.max(0, date - now);
}

export class HttpError extends Error {
  constructor(
    public status: number,
    url: string,
    public retryAfterMs?: number, // espera pedida pelo Retry-After, se veio
  ) {
    super(`HTTP ${status} em ${url}`);
  }
}
