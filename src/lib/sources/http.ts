export const sleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

type FetchJsonOptions = {
  timeoutMs?: number; // desiste da requisição depois desse tempo
  retries?: number; // quantas vezes tentar de novo se falhar
  retryDelayMs?: number; // espera antes de tentar de novo
};

// GET que devolve JSON, com timeout e retry simples.
// Não tenta de novo em erros 4xx (ex.: 404 = empresa não existe): repetir não adianta.
export async function fetchJson(url: string, options: FetchJsonOptions = {}): Promise<unknown> {
  const { timeoutMs = 10_000, retries = 1, retryDelayMs = 2_000 } = options;

  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new HttpError(response.status, url);
      }
      return await response.json();
    } catch (error) {
      const isClientError = error instanceof HttpError && error.status < 500;
      if (isClientError || attempt >= retries) throw error;
      await sleep(retryDelayMs);
    }
  }
}

export class HttpError extends Error {
  constructor(
    public status: number,
    url: string,
  ) {
    super(`HTTP ${status} em ${url}`);
  }
}
