import { describe, expect, it } from "vitest";
import { scoreTone } from "@/lib/matching/score-tone";

// Faixas da nota no redesign: ≥ 80 alta, 60–79 média, < 60 baixa.
describe("scoreTone", () => {
  it.each([
    [100, "high"],
    [80, "high"],
    [79, "mid"],
    [60, "mid"],
    [59, "low"],
    [0, "low"],
  ] as const)("nota %i → %s", (score, tone) => {
    expect(scoreTone(score)).toBe(tone);
  });
});
