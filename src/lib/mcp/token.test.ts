import { describe, expect, it } from "vitest";
import { generateToken, hashToken, parseBearerToken, TOKEN_PREFIX } from "./token";

describe("generateToken", () => {
  it("começa com o prefixo e tem 256 bits aleatórios", () => {
    const token = generateToken();
    expect(token.startsWith(TOKEN_PREFIX)).toBe(true);
    // 32 bytes em base64url = 43 caracteres
    expect(token.length).toBe(TOKEN_PREFIX.length + 43);
    expect(token.slice(TOKEN_PREFIX.length)).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("gera um token diferente a cada chamada", () => {
    expect(generateToken()).not.toBe(generateToken());
  });
});

describe("hashToken", () => {
  it("é determinístico e não contém o token", () => {
    const token = generateToken();
    expect(hashToken(token)).toBe(hashToken(token));
    expect(hashToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashToken(token)).not.toContain(token);
  });

  it("tokens diferentes têm hashes diferentes", () => {
    expect(hashToken(generateToken())).not.toBe(hashToken(generateToken()));
  });
});

describe("parseBearerToken", () => {
  it("extrai o token do header", () => {
    expect(parseBearerToken("Bearer vagas_abc")).toBe("vagas_abc");
    expect(parseBearerToken("bearer   vagas_abc ")).toBe("vagas_abc");
  });

  it("recusa header ausente ou em outro formato", () => {
    expect(parseBearerToken(null)).toBeNull();
    expect(parseBearerToken("")).toBeNull();
    expect(parseBearerToken("vagas_abc")).toBeNull();
    expect(parseBearerToken("Basic vagas_abc")).toBeNull();
    expect(parseBearerToken("Bearer vagas_abc extra")).toBeNull();
  });

  it("recusa token sem o prefixo do app", () => {
    expect(parseBearerToken("Bearer ghp_abc")).toBeNull();
  });
});
