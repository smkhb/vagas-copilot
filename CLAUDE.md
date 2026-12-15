# CLAUDE.md

Instruções para o Claude Code neste repositório. A especificação completa está em `docs/SPEC.md` — leia antes de qualquer tarefa.

## Contexto
- Projeto de portfólio de um dev júnior. **Prefira código simples e legível a código esperto.** Eu preciso entender e explicar tudo numa entrevista.
- Ao introduzir um conceito novo (ex.: RLS, server actions, upsert), explique em 2–3 linhas no resumo final.

## Stack
Next.js (App Router) + TypeScript strict, Tailwind + shadcn/ui, Supabase (Postgres, Auth, Storage), Drizzle ORM, Zod, Anthropic SDK, Vitest, Playwright. Deploy na Vercel.

## Comandos
- `npm run dev` — servidor local
- `npm run lint` / `npm run typecheck` / `npm test` — rodar antes de dizer que terminou
- `npm run db:generate` / `npm run db:migrate` — migrations Drizzle

## Estrutura
```
src/
  app/                 rotas e páginas
  components/          componentes de UI
  lib/
    db/                schema Drizzle e client
    sources/           adapters de vagas (gupy.ts, greenhouse.ts) — mesma interface JobSource
    matching/          prefilter.ts, score.ts (IA), prompts.ts
    insights/          skills.ts (extração), gaps.ts (lacunas), cv-analysis.ts (IA)
    supabase/          clients server/browser
  config/
    companies.ts       tokens de empresas Greenhouse/Lever + flag international
    skills.ts          dicionário de skills com sinônimos
docs/SPEC.md
```

## Regras
- Trabalhe **uma fase do SPEC por vez**. Não adiante features de fases futuras.
- Antes de codar algo não trivial, proponha um plano curto e espere meu ok.
- Toda saída de IA é validada com Zod. Toda entrada de rota de API também.
- Nunca colocar segredos no código. Nova variável de ambiente → adicionar em `.env.example` com comentário.
- **Nunca** implementar scraping de LinkedIn/Indeed nem envio automático de candidatura (ver SPEC §1).
- Adapters de fontes externas: timeout, retry simples, 1 req/s, e falha de uma fonte não derruba as outras.
- Escreva teste Vitest para lógica pura (adapters com fixture JSON, prefilter, parse da resposta da IA).
- Commits pequenos em português no padrão Conventional Commits (`feat:`, `fix:`, `chore:`…).
- Ao terminar uma tarefa: rode lint, typecheck e testes, e me diga o que mudou e o que testar manualmente.

## Estado atual
Fase: **7 — MCP (pós-MVP)** (Fases 0–6 concluídas: https://vagas-copilot.vercel.app). Mudanças pós-MVP concluídas: §12.1 a §12.7 e o redesign dark mode (épica #22) (atualize esta linha a cada fase concluída)
