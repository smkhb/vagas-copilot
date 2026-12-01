import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import fixture from "./__fixtures__/greenhouse.json";
import { createGreenhouseSource } from "./greenhouse";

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
