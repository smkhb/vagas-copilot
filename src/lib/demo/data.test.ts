import { describe, expect, it } from "vitest";
import { DEMO_APPLICATIONS, buildDemoApplications, type SavedLetter } from "./data";

const now = new Date("2026-12-03T12:00:00Z");
const jobIds = ["j1", "j2", "j3", "j4", "j5", "j6"];

describe("buildDemoApplications", () => {
  it("cria uma candidatura por item do plano, na ordem das vagas", () => {
    const { rows } = buildDemoApplications(jobIds, new Map(), now);
    expect(rows.map((r) => [r.jobId, r.status])).toEqual(
      DEMO_APPLICATIONS.map((plan, i) => [jobIds[i], plan.status]),
    );
  });

  it("calcula a data de aplicação a partir de daysAgo", () => {
    const { rows } = buildDemoApplications(jobIds, new Map(), now);
    expect(rows[0].appliedAt).toBeNull(); // salva
    expect(rows[2].appliedAt).toEqual(new Date("2026-11-30T12:00:00Z")); // 3 dias antes
  });

  it("pede carta só para as vagas do plano com carta e ainda sem carta salva", () => {
    const saved: SavedLetter = {
      coverLetter: "Carta pronta",
      fitSummary: ["a", "b", "c"],
      coverLetterGeneratedAt: now,
    };
    const { rows, needLetter } = buildDemoApplications(jobIds, new Map([["j1", saved]]), now);
    expect(rows[0].coverLetter).toBe("Carta pronta");
    expect(needLetter).toEqual(["j3"]);
  });

  it("ignora carta salva de vaga que não deveria ter carta", () => {
    const saved: SavedLetter = { coverLetter: "x", fitSummary: null, coverLetterGeneratedAt: null };
    const { rows } = buildDemoApplications(jobIds, new Map([["j2", saved]]), now);
    expect(rows[1].coverLetter).toBeNull();
  });

  it("cria menos cards quando há poucas vagas com nota", () => {
    const { rows, needLetter } = buildDemoApplications(["j1"], new Map(), now);
    expect(rows).toHaveLength(1);
    expect(needLetter).toEqual(["j1"]);
  });
});
