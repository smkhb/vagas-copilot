# Vagas Copilot

Webapp que busca vagas de dev compatíveis com o meu perfil, ranqueia por aderência com IA, gera material de candidatura e acompanha as candidaturas num kanban.

**🔗 No ar:** https://vagas-copilot.vercel.app

> 🚧 Em construção — fase atual: **4 (Tracker + Carta)**. A especificação completa está em [`docs/SPEC.md`](docs/SPEC.md).

## Rodando localmente

Requer Node 24+.

```bash
npm install
cp .env.example .env.local   # preencha as variáveis (quando houver)
npm run dev                  # http://localhost:3000
```

## Scripts

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Build de produção |
| `npm run lint` | ESLint |
| `npm run typecheck` | Gera os tipos de rotas do Next e roda o `tsc` |
| `npm test` | Testes unitários (Vitest) |

## Stack

Next.js (App Router) · TypeScript · Tailwind CSS · shadcn/ui · Vitest · Vercel
