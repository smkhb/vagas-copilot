import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./__fixtures__/greenhouse.json";
import singleJobFixture from "./__fixtures__/greenhouse-job.json";
import { createGreenhouseSource, fetchGreenhouseJob } from "./greenhouse";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const query = { terms: [], sinceDays: 30 };

describe("createGreenhouseSource", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-01T12:00:00Z"), toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("empresa internacional: guarda só vagas com local no Brasil/LATAM", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(fixture)));

    const jobs = await createGreenhouseSource({
      companies: [{ token: "exemplo", name: "Exemplo Inc", international: true }],
      delayMs: 0,
    }).fetchJobs(query);

    // Dublin fica de fora.
    expect(jobs.map((j) => j.externalId)).toEqual(["2001", "2003"]);
    expect(jobs[0]).toMatchObject({
      source: "greenhouse",
      title: "Software Engineer, Backend",
      company: "Exemplo Inc",
      location: "Remote, Brazil",
      workplaceType: "remoto",
      description: "We use Go (golang), Kafka & PostgreSQL.",
      url: "https://job-boards.greenhouse.io/exemplo/jobs/2001",
      isInternational: true,
    });
    expect(jobs[1].workplaceType).toBe("hibrido");
  });

  it("empresa brasileira: guarda todas as vagas", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(fixture)));

    const jobs = await createGreenhouseSource({
      companies: [{ token: "exemplo", name: "Exemplo", international: false }],
      delayMs: 0,
    }).fetchJobs(query);

    expect(jobs).toHaveLength(3);
    expect(jobs.every((j) => !j.isInternational)).toBe(true);
  });

  it("empresa internacional: aceita vagas de até 60 dias atrás", async () => {
    const old = {
      jobs: [{ ...fixture.jobs[0], first_published: "2026-10-15T09:00:00-03:00" }],
    };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(old)));

    const source = (international: boolean) =>
      createGreenhouseSource({
        companies: [{ token: "exemplo", name: "Exemplo", international }],
        delayMs: 0,
      });

    // 47 dias atrás: entra para a internacional, fica de fora para a brasileira.
    expect(await source(true).fetchJobs(query)).toHaveLength(1);
    expect(await source(false).fetchJobs(query)).toHaveLength(0);
  });

  it("se uma empresa falhar, continua com as outras", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response("Not found", { status: 404 }))
      .mockResolvedValueOnce(jsonResponse(fixture));
    vi.stubGlobal("fetch", fetchMock);

    const jobs = await createGreenhouseSource({
      companies: [
        { token: "nao-existe", name: "X", international: false },
        { token: "exemplo", name: "Exemplo", international: false },
      ],
      delayMs: 0,
    }).fetchJobs(query);

    expect(fetchMock).toHaveBeenCalledTimes(2); // 404 não tenta de novo
    expect(jobs).toHaveLength(3);
  });
});

describe("fetchGreenhouseJob (§12.2)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("RN-M1: fetches job through the source adapter", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(singleJobFixture));
    vi.stubGlobal("fetch", fetchMock);

    const job = await fetchGreenhouseJob("novaempresa", "3001", []);

    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://boards-api.greenhouse.io/v1/boards/novaempresa/jobs/3001",
    );
    expect(job).toMatchObject({
      source: "greenhouse",
      externalId: "3001",
      title: "Desenvolvedor Backend Júnior",
      company: "Nova Empresa", // empresa fora da config: nome vem da API
      location: "Remote, Brazil",
      workplaceType: "remoto",
      description: "Trabalhamos com Node.js e PostgreSQL.",
      url: "https://job-boards.greenhouse.io/novaempresa/jobs/3001",
      isInternational: false, // local no Brasil
    });
  });

  it("empresa da config usa o nome e o flag internacional da config", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(singleJobFixture)));

    const job = await fetchGreenhouseJob("novaempresa", "3001", [
      { token: "novaempresa", name: "Nova (config)", international: true },
    ]);

    expect(job).toMatchObject({ company: "Nova (config)", isInternational: true });
  });

  it("empresa fora da config com local fora do Brasil é internacional", async () => {
    const abroad = { ...singleJobFixture, location: { name: "Dublin, Ireland" } };
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse(abroad)));

    const job = await fetchGreenhouseJob("novaempresa", "3001", []);

    expect(job?.isInternational).toBe(true);
  });

  it("RN-M10: closed job shows an error and saves nothing", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ status: 404 }, 404));
    vi.stubGlobal("fetch", fetchMock);

    // null = vaga encerrada ou não encontrada; a action mostra a mensagem e não salva.
    expect(await fetchGreenhouseJob("novaempresa", "9999", [])).toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
