# Progresso

## Feito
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
- §12.4 CV para a vaga (branch `feat-4/cv-para-vaga`, 2026-12-07): código e testes puros prontos (lint, typecheck e 238 testes passando). Migration 0015 (3 colunas em `applications`) aplicada e conferida no banco. Testado à mão pelo usuário (2026-12-07). PR #13 aberto, aguardando merge.

## Próximo
- Colar uma vez um link do Greenhouse em produção. No dia seguinte, depois da ingestão, conferir se `added_by` continua preenchido (RN-M8).
- PR separado: testes de banco para RN-M3, M4, M6, M7, M8 e M9. Decidido (2026-12-04): usar um Postgres separado, nunca o `DATABASE_URL` de produção; opção preferida é PGlite (devDependency nova, pedir ok).

## Perguntas em aberto
- Recalcular `job_matches` quando o perfil ganha skills novas (§12.1)?
