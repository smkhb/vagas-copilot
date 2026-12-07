import { describe, expect, it } from "vitest";
import { HttpError } from "@/lib/sources/http";
import {
  MAX_README_CHARS,
  README_NOT_FOUND_ERROR,
  README_RATE_LIMIT_ERROR,
  fetchReadme,
  parseRepoUrl,
} from "./readme";

describe("parseRepoUrl", () => {
  it.each([
    "https://github.com/ana/app",
    "https://github.com/ana/app.git",
    "https://github.com/ana/app/",
    "https://github.com/ana/app/tree/main",
  ])("RN-C1: parses GitHub repo URLs (%s)", (url) => {
    expect(parseRepoUrl(url)).toEqual({ owner: "ana", repo: "app" });
  });

  it.each([
    "http://github.com/a/b",
    "https://gitlab.com/a/b",
    "https://github.com/a",
    "javascript:alert(1)",
  ])("RN-C1: rejects non-GitHub or invalid repo URLs (%s)", (url) => {
    expect(parseRepoUrl(url)).toBeNull();
  });
});

const repo = { owner: "ana", repo: "app" };

describe("fetchReadme", () => {
  it("RN-C2: README is decoded and truncated", async () => {
    const original = "a".repeat(10_000);
    // A API manda o base64 quebrado em linhas; o decode precisa ignorar as quebras.
    const base64 = Buffer.from(original).toString("base64").replace(/(.{60})/g, "$1\n");
    let calledUrl = "";

    const result = await fetchReadme(repo, async (url) => {
      calledUrl = url;
      return { content: base64, encoding: "base64" };
    });

    expect(calledUrl).toBe("https://api.github.com/repos/ana/app/readme");
    expect(result).toEqual({ ok: true, text: "a".repeat(MAX_README_CHARS) });
  });

  it("RN-C2: missing repo shows an error", async () => {
    const result = await fetchReadme(repo, async () => {
      throw new HttpError(404, "https://api.github.com/repos/ana/app/readme");
    });
    expect(result).toEqual({ ok: false, error: README_NOT_FOUND_ERROR });
    expect(README_NOT_FOUND_ERROR).toMatch(/repositório não encontrado ou privado/i);
  });

  it("RN-C2: rate limit shows an error", async () => {
    const result = await fetchReadme(repo, async () => {
      throw new HttpError(403, "https://api.github.com/repos/ana/app/readme");
    });
    expect(result).toEqual({ ok: false, error: README_RATE_LIMIT_ERROR });
  });
});
