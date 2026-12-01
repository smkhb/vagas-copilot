import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchJson, HttpError } from "./http";

afterEach(() => vi.unstubAllGlobals());

describe("fetchJson", () => {
  it("devolve o JSON da resposta", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok: true })));
    await expect(fetchJson("https://api.test")).resolves.toEqual({ ok: true });
  });

  it("tenta de novo uma vez quando o servidor falha (5xx)", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("erro", { status: 503 }))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { retryDelayMs: 0 })).resolves.toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("desiste depois das tentativas e propaga o erro", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("erro", { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { retryDelayMs: 0 })).rejects.toThrow(HttpError);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("não tenta de novo em erro do cliente (4xx)", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("não existe", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { retryDelayMs: 0 })).rejects.toThrow("HTTP 404");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("tenta de novo quando a requisição estoura o tempo", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { retryDelayMs: 0 })).resolves.toEqual({ ok: true });
  });
});
