import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./__fixtures__/gupy.json";
import { createGupySource } from "./gupy";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

describe("createGupySource", () => {
  beforeEach(() => {
    // "Hoje" fixo para o filtro de 30 dias ser previsível.
    vi.useFakeTimers({ now: new Date("2026-12-01T12:00:00Z"), toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("normaliza as vagas e descarta as mais antigas que o período pedido", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(fixture));
    vi.stubGlobal("fetch", fetchMock);

    const jobs = await createGupySource({ delayMs: 0 }).fetchJobs({
      terms: ["desenvolvedor"],
      sinceDays: 30,
    });

    // A vaga 1003 é de setembro: fica de fora.
    expect(jobs.map((j) => j.externalId)).toEqual(["1001", "1002"]);
    expect(jobs[0]).toEqual({
      source: "gupy",
      externalId: "1001",
      title: "Desenvolvedor Front-end Júnior",
      company: "Empresa Exemplo",
      location: "São Paulo, São Paulo",
      workplaceType: "remoto",
      description:
        "Buscamos pessoa desenvolvedora com React e TypeScript. Diferencial: testes com Jest.",
      url: "https://exemplo.gupy.io/job/1001",
      publishedAt: new Date("2026-11-28T10:00:00.000Z"),
      isInternational: false,
    });
    expect(jobs[1].company).toBe("Empresa confidencial");
    expect(jobs[1].workplaceType).toBe("hibrido");
  });

  it("monta a URL com termo, limite e offset", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(fixture));
    vi.stubGlobal("fetch", fetchMock);

    await createGupySource({ delayMs: 0 }).fetchJobs({ terms: ["full stack"], sinceDays: 30 });

    const url = new URL(fetchMock.mock.calls[0][0]);
    expect(url.origin + url.pathname).toBe("https://portal.gupy.io/api/job-search/jobs");
    expect(url.searchParams.get("jobName")).toBe("full stack");
    expect(url.searchParams.get("limit")).toBe("100");
    expect(url.searchParams.get("offset")).toBe("0");
  });

  it("busca a próxima página quando a atual veio cheia e recente", async () => {
    const recentJob = fixture.data[0];
    const fullPage = {
      data: Array.from({ length: 100 }, (_, i) => ({ ...recentJob, id: i + 1 })),
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(fullPage))
      .mockResolvedValueOnce(jsonResponse({ data: [{ ...recentJob, id: 500 }] }));
    vi.stubGlobal("fetch", fetchMock);

    const jobs = await createGupySource({ delayMs: 0 }).fetchJobs({
      terms: ["desenvolvedor"],
      sinceDays: 30,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(new URL(fetchMock.mock.calls[1][0]).searchParams.get("offset")).toBe("100");
    expect(jobs).toHaveLength(101);
  });

  it("RN-R7: one failing term keeps the others", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse({ message: "not found" }, 404)) // 404 não é repetido
      .mockResolvedValueOnce(jsonResponse(fixture));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});

    const jobs = await createGupySource({ delayMs: 0 }).fetchJobs({
      terms: ["termo-quebrado", "desenvolvedor"],
      sinceDays: 30,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(jobs.map((j) => j.externalId)).toEqual(["1001", "1002"]);
  });

  it("falha com erro claro se a API mudar de formato", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ vagas: [] })));

    await expect(
      createGupySource({ delayMs: 0 }).fetchJobs({ terms: ["dev"], sinceDays: 30 }),
    ).rejects.toThrow();
  });
});
