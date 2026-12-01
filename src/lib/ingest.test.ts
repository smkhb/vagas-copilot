import { describe, expect, it } from "vitest";
import { contentHash, dedupeJobs, fetchFromSources, toJobRow } from "./ingest";
import type { JobSource, NormalizedJob } from "./sources/types";

const job: NormalizedJob = {
  source: "gupy",
  externalId: "1",
  title: "Desenvolvedor Front-end Júnior",
  company: "Empresa",
  location: "Recife, Pernambuco",
  workplaceType: "remoto",
  description: "Usamos React, TypeScript e Jest.",
  url: "https://exemplo.gupy.io/job/1",
  publishedAt: new Date("2026-11-28T10:00:00Z"),
  isInternational: false,
};

describe("toJobRow", () => {
  it("adiciona skills, área e hash à vaga", () => {
    const row = toJobRow(job);
    expect(row.skills).toEqual(["TypeScript", "React", "Jest"]);
    expect(row.area).toBe("frontend");
    expect(row.contentHash).toMatch(/^[a-f0-9]{64}$/);
  });
});

describe("contentHash", () => {
  it("é igual para o mesmo conteúdo e muda quando a descrição muda", () => {
    expect(contentHash(job)).toBe(contentHash({ ...job }));
    expect(contentHash(job)).not.toBe(contentHash({ ...job, description: "Outra" }));
  });

  it("não muda só porque a data de publicação mudou", () => {
    expect(contentHash(job)).toBe(contentHash({ ...job, publishedAt: new Date() }));
  });
});

describe("dedupeJobs", () => {
  it("remove a mesma vaga vinda de termos de busca diferentes", () => {
    const other = { ...job, externalId: "2" };
    expect(dedupeJobs([job, other, { ...job }])).toHaveLength(2);
  });
});

describe("fetchFromSources", () => {
  it("uma fonte com erro não derruba as outras", async () => {
    const working: JobSource = { name: "gupy", fetchJobs: async () => [job, { ...job }] };
    const broken: JobSource = {
      name: "greenhouse",
      fetchJobs: async () => {
        throw new Error("API fora do ar");
      },
    };

    const results = await fetchFromSources([working, broken], { terms: [], sinceDays: 30 });

    expect(results[0]).toEqual({ source: "gupy", ok: true, jobs: [job] });
    expect(results[1]).toEqual({ source: "greenhouse", ok: false, error: "API fora do ar" });
  });

  it("descarta vagas que não são de tecnologia", async () => {
    const sales = { ...job, externalId: "2", title: "Consultor Comercial Externo" };
    const source: JobSource = { name: "gupy", fetchJobs: async () => [job, sales] };

    const [result] = await fetchFromSources([source], { terms: [], sinceDays: 30 });

    expect(result).toEqual({ source: "gupy", ok: true, jobs: [job] });
  });
});
