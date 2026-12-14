import { afterEach, describe, expect, it, vi } from "vitest";
import { backoffDelay, fetchJson, HttpError, parseRetryAfter } from "./http";

afterEach(() => vi.unstubAllGlobals());

// `sleep` falso: não espera de verdade e guarda com quais valores foi chamado.
const fakeSleep = () => vi.fn<(ms: number) => Promise<void>>(async () => {});

const errorResponse = (status: number, headers: Record<string, string> = {}) =>
  new Response("erro", { status, headers });

describe("fetchJson", () => {
  it("devolve o JSON da resposta", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ ok: true })));
    await expect(fetchJson("https://api.test")).resolves.toEqual({ ok: true });
  });

  it("desiste depois das tentativas e propaga o erro", async () => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(500));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { sleep: fakeSleep() })).rejects.toThrow(HttpError);
    expect(fetchMock).toHaveBeenCalledTimes(3); // 1 tentativa + 2 retries (padrão)
  });

  it.each([400, 401, 403, 404, 501])("RN-R1: does not retry 400/401/403/404/501 (%i)", async (status) => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(status));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { sleep: fakeSleep() })).rejects.toMatchObject({
      status,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([408, 500, 502, 503, 504])("RN-R1: retries 408/500/502/503/504 (%i)", async (status) => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(errorResponse(status))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { sleep: fakeSleep() })).resolves.toEqual({
      ok: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("RN-R1: retries timeout and network errors", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"))
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchJson("https://api.test", { sleep: fakeSleep() })).resolves.toEqual({
      ok: true,
    });
  });

  it("RN-R2: exponential backoff with jitter", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(errorResponse(503))
      .mockResolvedValueOnce(errorResponse(503))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const sleep = fakeSleep();

    await fetchJson("https://api.test", { sleep, random: () => 1, baseDelayMs: 1_000 });

    expect(sleep.mock.calls).toEqual([[1_000], [2_000]]);
  });

  it("RN-R3: 429 waits for Retry-After in seconds", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(errorResponse(429, { "Retry-After": "2" }))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const sleep = fakeSleep();

    await expect(fetchJson("https://api.test", { sleep })).resolves.toEqual({ ok: true });
    expect(sleep.mock.calls).toEqual([[2_000]]);
  });

  it("RN-R3: Retry-After as an HTTP date", async () => {
    const now = Date.parse("2026-12-14T12:00:00Z");
    const in3s = new Date(now + 3_000).toUTCString(); // "Mon, 14 Dec 2026 12:00:03 GMT"
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(errorResponse(429, { "Retry-After": in3s }))
      .mockResolvedValueOnce(Response.json({ ok: true }));
    vi.stubGlobal("fetch", fetchMock);
    const sleep = fakeSleep();

    await fetchJson("https://api.test", { sleep, now: () => now });

    expect(sleep.mock.calls).toEqual([[3_000]]);
  });

  it("RN-R3: Retry-After above maxDelayMs fails fast", async () => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(429, { "Retry-After": "600" }));
    vi.stubGlobal("fetch", fetchMock);
    const sleep = fakeSleep();

    const error = await fetchJson("https://api.test", { sleep, maxDelayMs: 15_000 }).catch(
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(HttpError);
    expect(error).toMatchObject({ status: 429, retryAfterMs: 600_000 });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("RN-R4: deadline stops before sleeping", async () => {
    const fetchMock = vi.fn().mockResolvedValue(errorResponse(503));
    vi.stubGlobal("fetch", fetchMock);
    const sleep = fakeSleep();

    await expect(
      fetchJson("https://api.test", { sleep, random: () => 1, now: () => 0, deadline: 10 }),
    ).rejects.toMatchObject({ status: 503 });
    expect(sleep).not.toHaveBeenCalled();
  });
});

describe("backoffDelay", () => {
  it("RN-R2: delay never exceeds maxDelayMs", () => {
    expect(backoffDelay(10, 1_000, 15_000, () => 1)).toBe(15_000);
    expect(backoffDelay(10, 1_000, 15_000, () => 0)).toBe(0);
  });
});

describe("parseRetryAfter", () => {
  const now = Date.parse("2026-12-14T12:00:00Z");

  it("RN-R3: parses Retry-After", () => {
    expect(parseRetryAfter("120", now)).toBe(120_000);
    expect(parseRetryAfter(new Date(now + 5_000).toUTCString(), now)).toBe(5_000);
    expect(parseRetryAfter(new Date(now - 60_000).toUTCString(), now)).toBe(0);
    expect(parseRetryAfter("abc", now)).toBeNull();
    expect(parseRetryAfter(null, now)).toBeNull();
  });
});
