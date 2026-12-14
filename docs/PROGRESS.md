# Progresso

## Feito
- §12.4 CV para a vaga (PR #13, mergeado em 2026-12-07; migration 0015 aplicada; testado à mão).
- §12.3 Pesquisa da vaga + dica de projeto (PR #12, mergeado em 2026-12-07; migration 0014 aplicada).
- Fases 0–7 do SPEC (MVP + MCP), no ar em https://vagas-copilot.vercel.app.
- §12.1 Skills extraídas do CV (PR #9).
- §12.2 Adicionar vaga manualmente (PR #10, mergeado em 2026-12-04; migrations 0012 e 0013 aplicadas).
  - Testado em produção pelo usuário. Conferência no banco (só leitura, 2026-12-07):
    - 2 vagas `manual`, cada uma com `added_by` e sem duplicata (RN-M3, RN-M5);
    - as duas com nota (RN-M4) e candidatura (RN-M7);
    - nenhuma nota de vaga `manual` dada a outro usuário (RN-M6).
  - Ainda não exercitado em produção: o link do Greenhouse (nenhuma vaga de Gupy/Greenhouse com `added_by`), por isso RN-M8 também não pôde ser vista.

## Em andamento
- Redesign dark mode (épica em `docs/design/redesign/README.md`, PRs na branch `docs/redesign-dark-mode`). Etapas 1 (PRs #23 e #24) e 2 (`AppShell`, PR #25) mergeadas. Etapa 3 (`/vagas`) na branch `redesign/3-vagas`, 2026-12-14: lista + prévia da vaga escolhida (`?v=<id>`, mantém os filtros, `scroll={false}`), prévia a partir de 1024 px, card leva ao detalhe no celular, chips "tem/falta/neutro" (`jobSkillChips`, `getRankedJobs` passou a trazer `jobs.skills`), salvar vira ícone, "Marcar como fechada", "Ver detalhes". E2E atualizado com ok do usuário (link "Ver detalhes" e card por `v=<id>`). Fora por falta de dado: busca por texto, salário/CLT, "atualizado às", ícones ✓/! nos motivos. Mergeada (PR #26).
- Redesign etapa 4 (`/vagas/[id]`): abas + coluna lateral. Mergeada (PR #27).
- Redesign etapa 5 (`/candidaturas`, branch `redesign/5-candidaturas`, 2026-12-14): 4 `StatCard` (no quadro, aplicadas, com resposta "N de M", nota média) calculados por `applicationStats` no estado do kanban (mudam junto com o card; fechadas fora de todos), colunas com bolinha de cor por token e área "Arraste um card para cá", nota como pílula (`ScoreBadge size="pill"`), data curta `dd/mm`, `<select>` nativo com 44 px em tela de toque, "Fechadas (N)" sempre no cabeçalho (mesmo com 0, para o foco não cair no `<body>` ao reabrir a última) abrindo um `Dialog`; data de aplicação só fora de "Salva". Arrasto até coluna vazia conferido com Playwright. Corrigido o estouro de largura no celular (textos `sr-only` fora de um ancestral `relative`). E2E sem mudança. Lint, typecheck, unit (292) e E2E (3/3) passando; prints conferidos em 1440, 1024 e 390 px. Fora por falta de dado: "salva hoje" (a query não traz a data em que a vaga foi salva). Falta: testar à mão o arrastar entre colunas e abrir o PR.
- Redesign etapa 6 (`/mercado`, branch `redesign/6-mercado`, 2026-12-14): filtro Todas/Nacionais/Internacionais como links (`?origem=`, recorte feito na página antes do `computeSkillGaps`, contagens do total; origem com 0 vagas fica desabilitada), 3 cards "Estude primeiro" com barra âmbar, tabela com barra de % (15 linhas + "Ver todas", `?todas=1`), "Seu encaixe" (N de 20) e "Próximas lacunas" (até 6, depois das 3) em `market-view.ts` com testes, `SkillStatus` ("tem/falta") na coluna "Você". Saíram as classes `emerald-*` e o emoji. E2E: "3 skills para estudar" → heading "Estude primeiro". Fora por falta de dado: a frase explicativa do "Seu encaixe". Lint, typecheck, unit (301) e E2E (3/3) passando; prints em 1440, 1024 e 390 px. Falta: conferir à mão e abrir o PR.
- §12.7 Status "Fechada" (issue #18, branch `feat-7/vaga-fechada`, 2026-12-14): status `fechada` como arquivo, migration `0017_applications_status_fechada`, `getRankedJobs` exclui fechadas, seção "Fechadas (N)" com "Reabrir" no kanban, botão "Vaga fechada" em `/vagas` e `/vagas/[id]`, filtro no MCP. Testes RN-F1…F3 aprovados e passando. Migration `0017` aplicada em 2026-12-14 (enum conferido: `fechada` presente). E2E passando (3/3, inclui "fecha uma vaga e depois reabre"). Falta: testar à mão, abrir o PR e, depois do merge, atualizar a linha "Estado atual" do CLAUDE.md.
- §12.6 Pesquisa automática a partir da descrição da vaga (issue #17, branch `feat-6/pesquisa-auto`, 2026-12-14): modo `vaga`, kind `pesquisa_auto` (`MAX_AUTO_RESEARCH_PER_DAY=20`), `autoResearchIfMissing` com `after()` nos 4 gatilhos, botão "Gerar a partir da vaga". Testes RN-A5/A6/A7 aprovados e passando. Falta: aplicar a migration `0016_research_mode_vaga` **antes** do deploy, testar à mão RN-A1…A4, abrir o PR e, depois do merge, atualizar a linha "Estado atual" do CLAUDE.md.
- §12.5 Retry com backoff nas fontes (issue #15, branch `fix-5/retry-backoff`, 2026-12-14): `fetchJson` com backoff exponencial + full jitter, 429/408/425/5xx temporários repetíveis, `Retry-After` respeitado, `deadline` de 240 s na ingestão e try/catch por termo na Gupy. Testes RN-R1…R7 aprovados e passando. Falta: rodar a ingestão local e anotar o `durationMs`, abrir o PR e, depois do merge, atualizar a linha "Estado atual" do CLAUDE.md.
- Preparar o repositório para divulgação open source (branch `docs/open-source`, 2026-12-07): LICENSE MIT, README em PT-BR e inglês com as features pós-MVP e o passo a passo para subir a própria instância, CONTRIBUTING, SECURITY, CODE_OF_CONDUCT, templates de issue/PR e cron usando a variável `APP_URL`. Falta: criar a variável `APP_URL` no GitHub **antes do merge**, abrir o PR e ativar o "Private vulnerability reporting".

## Próximo
- Colar uma vez um link do Greenhouse em produção. No dia seguinte, depois da ingestão, conferir se `added_by` continua preenchido (RN-M8).
- PR separado: testes de banco para RN-M3, M4, M6, M7, M8 e M9. Decidido (2026-12-04): usar um Postgres separado, nunca o `DATABASE_URL` de produção; opção preferida é PGlite (devDependency nova, pedir ok).

## Perguntas em aberto
- Recalcular `job_matches` quando o perfil ganha skills novas (§12.1)?
