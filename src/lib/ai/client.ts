import Anthropic from "@anthropic-ai/sdk";

// Client da Anthropic compartilhado. É criado só na primeira chamada, para que
// importar os módulos de IA (nos testes, por exemplo) não exija ANTHROPIC_API_KEY.
let client: Anthropic | undefined;

export function getAnthropicClient(): Anthropic {
  // O SDK já repete sozinho erros temporários (429, 5xx) até 2 vezes.
  client ??= new Anthropic({ timeout: 90_000 });
  return client;
}
