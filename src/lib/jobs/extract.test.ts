import { describe, expect, it } from "vitest";
import { MIN_PASTED_TEXT, parseExtractResponse, pastedTextSchema } from "./extract";

describe("parseExtractResponse", () => {
  it("RN-M2: AI extracts fields from pasted text", () => {
    const response = JSON.stringify({
      title: "Desenvolvedora Front-end Júnior",
      company: "Empresa X",
      location: "São Paulo, SP",
      workplace_type: "hibrido",
    });

    expect(parseExtractResponse(response)).toEqual({
      title: "Desenvolvedora Front-end Júnior",
      company: "Empresa X",
      location: "São Paulo, SP",
      workplace_type: "hibrido",
    });
  });

  it("aceita local e modelo de trabalho nulos", () => {
    const response = JSON.stringify({
      title: "Dev Júnior",
      company: "Y",
      location: null,
      workplace_type: null,
    });
    expect(parseExtractResponse(response)).toMatchObject({ location: null, workplace_type: null });
  });

  it("devolve null para JSON inválido ou fora do formato", () => {
    expect(parseExtractResponse("não é json")).toBeNull();
    expect(parseExtractResponse(JSON.stringify({ title: "Dev" }))).toBeNull();
    expect(
      parseExtractResponse(
        JSON.stringify({ title: "", company: "Y", location: null, workplace_type: null }),
      ),
    ).toBeNull();
    expect(
      parseExtractResponse(
        JSON.stringify({ title: "Dev", company: "Y", location: null, workplace_type: "home office" }),
      ),
    ).toBeNull();
  });
});

describe("pastedTextSchema", () => {
  it("RN-M10: texto colado com menos de 200 caracteres é recusado", () => {
    expect(pastedTextSchema.safeParse("a".repeat(MIN_PASTED_TEXT - 1)).success).toBe(false);
    // espaços nas pontas não contam
    expect(pastedTextSchema.safeParse(`   ${"a".repeat(MIN_PASTED_TEXT - 1)}   `).success).toBe(false);
    expect(pastedTextSchema.safeParse("a".repeat(MIN_PASTED_TEXT)).success).toBe(true);
  });
});
