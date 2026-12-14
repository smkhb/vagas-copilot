import { describe, expect, it } from "vitest";
import { listApplicationsInput, searchJobsInput } from "./schemas";

describe("searchJobsInput", () => {
  it("aceita vazio e aplica o limite padrão", () => {
    expect(searchJobsInput.parse({})).toEqual({ limite: 20 });
  });

  it("aceita uma busca completa", () => {
    const input = { nota_minima: 80, dias: 1, modelo: "remoto", origem: "nacional", limite: 5 };
    expect(searchJobsInput.parse(input)).toEqual(input);
  });

  it("recusa valores fora do intervalo", () => {
    expect(searchJobsInput.safeParse({ nota_minima: 101 }).success).toBe(false);
    expect(searchJobsInput.safeParse({ nota_minima: 79.5 }).success).toBe(false);
    expect(searchJobsInput.safeParse({ dias: 0 }).success).toBe(false);
    expect(searchJobsInput.safeParse({ dias: 61 }).success).toBe(false);
    expect(searchJobsInput.safeParse({ limite: 51 }).success).toBe(false);
    expect(searchJobsInput.safeParse({ modelo: "qualquer" }).success).toBe(false);
  });

  it("ignora campos desconhecidos (como user_id)", () => {
    expect(searchJobsInput.parse({ user_id: "outro-usuario" })).toEqual({ limite: 20 });
  });
});

describe("listApplicationsInput", () => {
  it("aceita status do kanban ou nenhum", () => {
    expect(listApplicationsInput.parse({})).toEqual({});
    expect(listApplicationsInput.parse({ status: "entrevista" })).toEqual({ status: "entrevista" });
  });

  it('RN-F3: MCP accepts status "fechada"', () => {
    expect(listApplicationsInput.parse({ status: "fechada" })).toEqual({ status: "fechada" });
  });

  it("recusa status inexistente", () => {
    expect(listApplicationsInput.safeParse({ status: "contratado" }).success).toBe(false);
  });
});
