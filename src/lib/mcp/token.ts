import { createHash, randomBytes } from "node:crypto";

// Funções puras do token pessoal do MCP (sem banco), para dar para testar.

// Prefixo só para a pessoa reconhecer de onde é o token (igual "ghp_" do GitHub).
export const TOKEN_PREFIX = "vagas_";

// 32 bytes aleatórios = 256 bits: impossível de adivinhar na força bruta.
// base64url só usa letras, números, "-" e "_": dá para colar num header sem escapar.
export function generateToken(): string {
  return TOKEN_PREFIX + randomBytes(32).toString("base64url");
}

// O banco guarda só o hash. SHA-256 simples basta (não precisa de bcrypt) porque o
// token é aleatório e longo: não existe "dicionário" de tokens para testar.
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// "Bearer vagas_abc" → "vagas_abc". Qualquer outro formato → null.
export function parseBearerToken(header: string | null): string | null {
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  if (!match) return null;
  const token = match[1];
  return token.startsWith(TOKEN_PREFIX) ? token : null;
}
