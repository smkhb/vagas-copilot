import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import { createMcpServer } from "@/lib/mcp/server";
import { parseBearerToken } from "@/lib/mcp/token";
import { findUserIdByToken } from "@/lib/mcp/tokens";

// Servidor MCP: o Claude (ou outro cliente) conversa com o app por aqui.
// Autenticação: "Authorization: Bearer <token>", com o token gerado em /perfil.
//
// Modo "stateless": cada requisição HTTP cria um servidor e um transporte novos
// e não guardamos sessão. Combina com a Vercel, onde cada chamada pode cair numa
// instância diferente da função.
async function handle(request: Request): Promise<Response> {
  const token = parseBearerToken(request.headers.get("authorization"));
  const userId = token ? await findUserIdByToken(token) : null;

  if (!userId) {
    return Response.json(
      { error: "Token ausente ou inválido. Gere um em /perfil." },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="vagas-copilot"' } },
    );
  }

  const server = createMcpServer(userId);
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // sem sessão (stateless)
    enableJsonResponse: true, // responde JSON simples em vez de abrir um stream SSE
  });
  await server.connect(transport);
  return transport.handleRequest(request);
}

export { handle as GET, handle as POST, handle as DELETE };
