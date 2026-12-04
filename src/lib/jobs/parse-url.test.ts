import { describe, expect, it } from "vitest";
import { parseJobUrl } from "./parse-url";

describe("parseJobUrl", () => {
  it("RN-M1: parses supported job URLs", () => {
    // Greenhouse
    expect(parseJobUrl("https://job-boards.greenhouse.io/ebanx/jobs/7997208003")).toEqual({
      source: "greenhouse",
      externalId: "7997208003",
      company: "ebanx",
    });
    expect(parseJobUrl("https://boards.greenhouse.io/nubank/jobs/123?gh_src=abc")).toEqual({
      source: "greenhouse",
      externalId: "123",
      company: "nubank",
    });
    expect(
      parseJobUrl("https://boards.greenhouse.io/embed/job_app?for=nubank&token=456"),
    ).toEqual({ source: "greenhouse", externalId: "456", company: "nubank" });

    // Gupy: formato clássico e o novo, com o id em base64
    expect(parseJobUrl("https://exemplo.gupy.io/jobs/1001")).toEqual({
      source: "gupy",
      externalId: "1001",
    });
    expect(
      parseJobUrl(
        "https://vempraquod.gupy.io/job/eyJqb2JJZCI6MTI4NzEzODIsInNvdXJjZSI6Imd1cHlfcG9ydGFsIn0=?jobBoardSource=gupy_portal",
      ),
    ).toEqual({ source: "gupy", externalId: "12871382" });

    // Lever e outros sites vão para o caminho do texto colado
    expect(parseJobUrl("https://jobs.lever.co/empresa/0b1c2d3e-aaaa-bbbb-cccc-1234567890ab")).toBeNull();
    expect(parseJobUrl("https://www.linkedin.com/jobs/view/4000000000")).toBeNull();
    expect(parseJobUrl("https://empresa.com.br/carreiras/dev-junior")).toBeNull();
  });

  it("recusa links malformados ou que só imitam o domínio", () => {
    expect(parseJobUrl("não é url")).toBeNull();
    expect(parseJobUrl("ftp://exemplo.gupy.io/jobs/1")).toBeNull();
    expect(parseJobUrl("https://gupy.io.golpe.com/jobs/1")).toBeNull();
    expect(parseJobUrl("https://golpe.com/job-boards.greenhouse.io/x/jobs/1")).toBeNull();
    expect(parseJobUrl("https://job-boards.greenhouse.io/ebanx")).toBeNull();
    expect(parseJobUrl("https://exemplo.gupy.io/job/nao-e-base64")).toBeNull();
    expect(parseJobUrl("https://job-boards.greenhouse.io/ebanx/jobs/abc")).toBeNull();
  });
});
