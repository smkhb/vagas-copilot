# Progresso

## Feito
- Fases 0–7 do SPEC (MVP + MCP), no ar em https://vagas-copilot.vercel.app.
- §12.1 Skills extraídas do CV (PR #9).

## Em andamento — §12.2 Adicionar vaga manualmente (branch `feat-2/vaga-manual`)
- [x] SPEC: testes aprovados; Lever vai para o texto colado; Gupy sem endpoint por id.
- [x] Banco: `manual` no enum `job_source` (0012) e `jobs.added_by` + RLS (0013).
- [x] Isolamento: `visibleJobsCondition` nas queries que leem `jobs`; `/mercado` ignora `manual`.
- [x] `parseJobUrl`, `fetchGreenhouseJob`, extração com IA, `scoreAndSaveMatch`, limite diário.
- [x] Actions `addJobFromUrl`, `extractJobFields`, `saveManualJob`.
- [x] Modal "Adicionar vaga", selo "Adicionada por você", filtro "Adicionadas por mim".
- [ ] Rodar `npm run db:migrate` (precisa de ok).
- [ ] Teste manual do checklist (ver abaixo) e PR.

## Próximo
- Abrir PR da §12.2 depois do teste manual.

## Perguntas em aberto
- Recalcular `job_matches` quando o perfil ganha skills novas (§12.1)?
- Se o usuário B cola o link de uma vaga do Greenhouse que A já adicionou, o selo fica só para A (`added_by` guarda a primeira pessoa). Ok?
- RN-M3, M4, M6, M7, M8 e M9 dependem do banco e não têm teste automatizado (o projeto não tem testes de banco). Vale criar?

## Checklist manual da §12.2
1. Link do Greenhouse novo → vaga com nota, selo e em "Salva" no kanban.
2. Mesmo link de novo → abre a existente, sem registro novo.
3. Link do LinkedIn → pede o texto; colo, confiro e salvo como `manual`.
4. Outro usuário não vê a vaga manual; `/vagas/[id]` dela dá 404.
5. `/mercado` não conta a vaga manual.
6. Link do Greenhouse encerrado → "Vaga encerrada ou não encontrada." e nada salvo.
7. `MAX_MANUAL_ADDS_PER_DAY=1` → a 2ª adição é bloqueada.
