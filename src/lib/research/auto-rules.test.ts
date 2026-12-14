import { describe, expect, it } from "vitest";
import { shouldAutoResearch, type AutoResearchInput } from "./auto-rules";

const normal: AutoResearchInput = {
  isDemo: false,
  descriptionLength: 1500,
  usedToday: 0,
  maxPerDay: 20,
  hasResearch: false,
};

describe("shouldAutoResearch (§12.6)", () => {
  it("RN-A5: demo profile skips auto research", () => {
    expect(shouldAutoResearch({ ...normal, isDemo: true })).toBe(false);
  });

  it("RN-A5: short description skips auto research", () => {
    expect(shouldAutoResearch({ ...normal, descriptionLength: 199 })).toBe(false);
    expect(shouldAutoResearch({ ...normal, descriptionLength: 200 })).toBe(true);
  });

  it("RN-A5: existing research skips auto research", () => {
    expect(shouldAutoResearch({ ...normal, hasResearch: true })).toBe(false);
  });

  it("RN-A6: daily auto limit skips auto research", () => {
    expect(shouldAutoResearch({ ...normal, usedToday: 20 })).toBe(false);
    expect(shouldAutoResearch({ ...normal, usedToday: 19 })).toBe(true);
  });

  it("RN-A5: normal case runs auto research", () => {
    expect(shouldAutoResearch(normal)).toBe(true);
  });
});
