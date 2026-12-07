# Contribuindo com o Vagas Copilot

> 🇺🇸 English speakers: issues and pull requests in English are welcome. The app and the docs are in Portuguese because the project targets the Brazilian job market.

Obrigado por querer ajudar! Este projeto foi feito por um dev júnior aprendendo, e contribuições de quem também está começando são muito bem-vindas.

## Por onde começar

As contribuições mais fáceis, boas para um primeiro PR:

- **Adicionar uma empresa do Greenhouse** em [`src/config/companies.ts`](src/config/companies.ts). Antes, abra `https://boards-api.greenhouse.io/v1/boards/{token}/jobs` e confira se responde com vagas. Marque `international: true` se for uma empresa de fora que contrata no Brasil.
- **Adicionar uma skill ou um sinônimo** ao dicionário em [`src/config/skills.ts`](src/config/skills.ts). Os sinônimos vão em minúsculas e sem acento. Inclua um caso no teste de [`src/lib/insights/skills.test.ts`](src/lib/insights/skills.test.ts).
- **Corrigir textos e documentação.**
- Issues com a label `good first issue`.

Para algo maior (uma tela nova, uma fonte de vagas nova, mudança no banco), **abra uma issue antes** para combinarmos a ideia. Toda mudança grande começa por uma seção no [`docs/SPEC.md`](docs/SPEC.md), com regras numeradas e testes de aceitação.

## Rodando o projeto

Siga o passo a passo em [Rode a sua instância](README.md#rode-a-sua-instância). Para mudanças que não chamam a IA, você não precisa gastar com a API da Anthropic: os testes unitários rodam sem chave nenhuma.

## Regras do projeto

Elas valem para todo PR e explicam por que o código é como é:

- **Nada de scraping de LinkedIn, Indeed ou de qualquer site que proíba nos termos.** E nada de candidatura automática: quem se candidata é sempre a pessoa (veja o [README](README.md#o-problema)).
- **Fontes de vagas** só por API pública de leitura, com timeout, retry simples e no máximo 1 requisição por segundo. A falha de uma fonte não pode derrubar as outras.
- **Toda saída de IA é validada com Zod**, e toda entrada de rota de API e de server action também.
- **Isolamento entre usuários:** toda consulta a dado pessoal filtra pelo usuário logado. Recurso de outra pessoa responde "não encontrado" (404), nunca "proibido".
- **Segredos nunca entram no código.** Uma variável de ambiente nova entra no [`.env.example`](.env.example) com um comentário explicando.
- **Testes:** lógica pura (adapters com fixture JSON, pré-filtro, parse da resposta da IA) ganha teste Vitest.
- **Código simples e legível** vale mais que código esperto.

## Fluxo de trabalho

1. Faça um fork e crie uma branch a partir da `main`: `<tipo>/<descricao-curta>`, em minúsculas (ex.: `feat/fonte-lever`, `fix/filtro-remoto`, `docs/readme`).
2. Commits pequenos no padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/), em português: `feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`.
3. Mudou o banco? Edite [`src/lib/db/schema.ts`](src/lib/db/schema.ts) e gere a migration com `npm run db:generate`. Nunca edite uma migration que já existe.
4. Antes de abrir o PR, rode:

   ```bash
   npm run lint && npm run typecheck && npm test
   ```

   O CI roda os mesmos comandos em todo PR.
5. Abra o PR preenchendo o template: o que muda, por que e como testar.

## Código de conduta

Este projeto segue o [Código de Conduta](CODE_OF_CONDUCT.md). Ao participar, você concorda em respeitá-lo.
