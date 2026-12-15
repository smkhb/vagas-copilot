# Progresso

## Feito
- Redesign dark mode (épica #22, `docs/design/redesign/README.md`): 8 etapas, PRs #23 a #31 na branch `docs/redesign-dark-mode`, que entrou em `main` pelo PR #32 (mergeado em 2026-12-14). Ficaram de fora por falta de dado: busca por texto, salário/CLT e "atualizado às" em `/vagas`; "salva hoje" no kanban; a frase explicativa do "Seu encaixe" no `/mercado`; o parágrafo-resumo da análise do CV.
- §12.7 Status "Fechada" (PR #21, mergeado em 2026-12-14; migration 0017 aplicada).
- §12.6 Pesquisa automática a partir da descrição da vaga (PR #20, mergeado em 2026-12-14).
- §12.5 Retry com backoff nas fontes (PR #19, mergeado em 2026-12-14).
- Repositório preparado para divulgação open source (PR #14, mergeado em 2026-12-07).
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
- README mais apresentativo (branch `docs/readme-apresentacao`, 2026-12-14): apresentação para quem procura vaga no topo (para quem é, como funciona em 3 passos, recursos como benefícios com 4 prints da interface nova em `public/screenshots/`), parte técnica no fim, sem perder conteúdo. `README.en.md` com a mesma estrutura. GIF gravado de novo com a interface escura (`scripts/record-demo.mjs` atualizado para os textos novos, gravado no build de produção). Falta: abrir o PR.

## Próximo
- Colar uma vez um link do Greenhouse em produção. No dia seguinte, depois da ingestão, conferir se `added_by` continua preenchido (RN-M8).
- PR separado: testes de banco para RN-M3, M4, M6, M7, M8 e M9. Decidido (2026-12-04): usar um Postgres separado, nunca o `DATABASE_URL` de produção; opção preferida é PGlite (devDependency nova, pedir ok).
- §12.6: confirmar que a migration `0016_research_mode_vaga` foi aplicada em produção e testar à mão RN-A1…A4 (o PROGRESS dizia "aplicar antes do deploy", e o PR #20 já foi mergeado).
- §12.7: testar à mão em produção (fechar e reabrir uma vaga).
- §12.5: rodar a ingestão local e anotar o `durationMs`.
- Open source: conferir se a variável `APP_URL` existe no GitHub (o cron depende dela) e ativar o "Private vulnerability reporting".

## Perguntas em aberto
- Recalcular `job_matches` quando o perfil ganha skills novas (§12.1)?
