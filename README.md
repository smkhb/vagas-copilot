# Vagas Copilot

[![CI](https://github.com/smkhb/vagas-copilot/actions/workflows/ci.yml/badge.svg)](https://github.com/smkhb/vagas-copilot/actions/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/licen%C3%A7a-MIT-blue.svg)](LICENSE)

🇺🇸 [Read in English](README.en.md)

### Encontre a sua primeira vaga em tecnologia sem abrir cem anúncios por dia.

O Vagas Copilot procura vagas de estágio e júnior todo dia, diz quais combinam com você e por quê, e prepara a carta e o CV para cada uma. Você só decide onde se candidatar.

**[▶ Experimente o demo](https://vagas-copilot.vercel.app)**: clique em **Ver demo sem cadastro**. Não precisa criar conta.

É **open source**. A versão no ar mostra o demo, mas não aceita novos cadastros, porque a IA roda numa chave paga do projeto. Para usar com o seu próprio perfil, [suba a sua instância](#rode-a-sua-instância): tudo cabe nos planos grátis do Supabase e da Vercel, e você paga só o uso da IA.

![Passeio pelo modo demo: lista de vagas com nota, carta de apresentação, kanban, mercado e análise do CV](public/demo.gif)

## Para quem é

Para quem está procurando a primeira vaga em desenvolvimento. Quem já passou por isso conhece a rotina: dezenas de anúncios por dia, descrições longas que no fim pedem 5 anos de experiência, uma carta escrita do zero para cada vaga e uma planilha que ninguém consegue manter em dia.

## Como funciona

1. **Conte quem você é.** Envie o seu CV em PDF e diga o que procura: cargo, nível, cidade e se prefere remoto. O app sugere as suas skills a partir do CV.
2. **Receba as vagas com nota.** Todo dia ele busca vagas novas e dá uma nota de 0 a 100 para cada uma, de acordo com o seu perfil. As que não têm nada a ver (vagas sênior, de outra área) nem aparecem.
3. **Candidate-se com tudo pronto.** Para cada vaga você tem uma carta de apresentação, um CV adaptado e uma pesquisa sobre a empresa. Você abre a vaga, confere e se candidata.

## O que ele faz por você

| | |
| --- | --- |
| ![Lista de vagas com nota e a prévia da vaga escolhida](public/screenshots/vagas.png) | ![Detalhe da vaga com a carta de apresentação pronta](public/screenshots/detalhe.png) |
| **Saiba por que a vaga combina com você.** Cada vaga vem com uma nota, três motivos em linguagem simples e as skills que você tem e que faltam. | **Carta e CV prontos, sem inventar nada.** A carta e o CV são escritos para aquela vaga usando só o que está no seu CV. Você edita e copia. |
| ![Kanban com as candidaturas e o resumo no topo](public/screenshots/candidaturas.png) | ![Tela Mercado com as skills mais pedidas e o que estudar primeiro](public/screenshots/mercado.png) |
| **Não perca a conta das candidaturas.** Um quadro mostra onde cada vaga está: salva, aplicada, entrevista, oferta ou rejeitada. | **Saiba o que estudar.** Veja as skills que mais aparecem nas vagas da sua área, quais você já tem e as 3 que mais valem a pena aprender. |

E mais:

- **Pesquisa da vaga:** o que a empresa faz, a stack dela, o dia a dia da vaga e uma ideia de projeto para chamar a atenção do recrutador.
- **Nota para o seu CV:** uma análise com dicas de reescrita no formato antes → depois.
- **Vagas de qualquer lugar:** achou uma vaga em outro site? Cole o link ou o texto do anúncio, e ela ganha nota como as outras.
- **Pergunte pelo Claude:** _"quais vagas novas acima de 80 saíram hoje?"_ (veja [Use pelo Claude](#use-pelo-claude-mcp)).

## Por que ele não se candidata por você

O Vagas Copilot faz tudo **até o clique final**: encontra, filtra, dá nota, prepara o texto e abre a vaga. **Quem se candidata é sempre você.** Isso é de propósito, e também uma limitação das plataformas:

- o **LinkedIn** proíbe automação e scraping nos termos de uso (risco de banir a conta);
- o **Greenhouse** tem API pública de leitura, mas o envio de candidatura exige a chave da empresa;
- a **Gupy** não oferece API de candidatura para candidatos.

Por isso as vagas automáticas vêm só de APIs públicas de leitura (Gupy e Greenhouse). Achou uma vaga em outro lugar? Você mesmo a adiciona.

## Construído em público

Este é o projeto de portfólio de um dev júnior, feito para aprender backend de verdade, com o [Claude Code](https://claude.com/claude-code) como par de programação. Cada funcionalidade começou por uma especificação com regras numeradas e testes de aceitação aprovados antes do código. Todo o processo está no repositório:

- [`docs/SPEC.md`](docs/SPEC.md): a especificação completa, com as fases de construção, as regras de negócio (RN) e os testes de aceitação de cada mudança;
- [`docs/PROGRESS.md`](docs/PROGRESS.md): o que está feito, o que está em andamento e as perguntas em aberto;
- [`docs/learning-log.md`](docs/learning-log.md): os conceitos que estudei pelo caminho (RLS, idempotência, upsert, transações…);
- [`docs/obs/`](docs/obs/): notas sobre decisões específicas (login com OAuth, custos de IA);
- [`CLAUDE.md`](CLAUDE.md): as instruções que o Claude Code segue neste repositório.

## Contribuindo

Contribuições são bem-vindas, principalmente de quem também está começando. Adicionar uma empresa ou uma skill ao dicionário é um ótimo primeiro PR. Leia o [`CONTRIBUTING.md`](CONTRIBUTING.md) e o [código de conduta](CODE_OF_CONDUCT.md). Achou uma falha de segurança? Siga o [`SECURITY.md`](SECURITY.md), não abra issue pública.

## Parte técnica

Daqui para baixo é para quem quer entender como o app foi feito ou rodar a sua própria instância.

- [Cada tela em detalhe](#cada-tela-em-detalhe)
- [Use pelo Claude (MCP)](#use-pelo-claude-mcp)
- [Arquitetura](#arquitetura)
- [Decisões técnicas](#decisões-técnicas)
- [Stack](#stack)
- [Rode a sua instância](#rode-a-sua-instância)
- [Scripts](#scripts)

### Cada tela em detalhe

| Tela | O quê |
| --- | --- |
| **Vagas** | Vagas ordenadas pela nota de aderência ao seu perfil, com 3 motivos e as skills que faltam. Filtros por origem (nacional/internacional), modelo, fonte e nota mínima. Você também pode **adicionar uma vaga** colando o link (Gupy ou Greenhouse) ou o texto do anúncio, de qualquer site. |
| **Detalhe** | **Pesquisa da vaga**: o que a empresa faz, que problema resolve, a stack dela e o dia a dia da vaga, mais **uma ideia de projeto** para chamar a atenção do recrutador. Funciona com busca na web ou com um texto que você cola. |
|  | **Carta de apresentação** curta e um resumo de "por que você encaixa", que você edita e copia. |
|  | **CV para esta vaga**: a IA reorganiza o seu CV para a vaga e inclui o projeto que você construiu (lê o README do GitHub). Ela não inventa nada, e uma checagem sem IA avisa se apareceu alguma skill que não está no seu CV. |
| **Candidaturas** | Kanban (salva → aplicada → entrevista → oferta / rejeitada) com arrastar e soltar e notas pessoais. |
| **Mercado** | As skills mais pedidas nas vagas da sua área nos últimos 30 dias, quais você tem e as 3 que mais valem estudar. |
| **Perfil** | Upload do CV em PDF, com **skills sugeridas a partir do CV** e análise com IA: nota em experiência, tecnologias e resultados, mais dicas de reescrita no formato antes → depois. Aqui também se gera o token do MCP. |

### Use pelo Claude (MCP)

O app tem um servidor [MCP](https://modelcontextprotocol.io) em `/api/mcp`. Com ele, você pergunta ao Claude em linguagem natural, por exemplo: _"quais vagas novas acima de 80 saíram hoje?"_. São 3 ferramentas, todas só de leitura: `buscar_vagas`, `listar_candidaturas` e `lacunas_de_skills`.

1. Em **Perfil → Acesso pelo Claude (MCP)**, gere um token pessoal. Ele aparece uma vez só; gerar de novo invalida o anterior.
2. No Claude Code:

```bash
claude mcp add --transport http vagas https://vagas-copilot.vercel.app/api/mcp \
  --header "Authorization: Bearer SEU_TOKEN"
```

Na sua instância, troque a URL pela do seu deploy.

### Arquitetura

```mermaid
flowchart LR
    subgraph GH["GitHub Actions (todo dia, 9h)"]
        cron["cron"]
    end

    subgraph Fontes["APIs públicas"]
        gupy["Gupy"]
        greenhouse["Greenhouse"]
        github["GitHub<br/>(README do projeto)"]
    end

    subgraph Vercel["Next.js na Vercel"]
        ingest["/api/cron/ingest<br/>adapters + extração de skills"]
        match["/api/cron/match<br/>pré-filtro + nota com IA"]
        demo["/api/cron/demo<br/>reset do modo demo"]
        pages["Páginas (server components)<br/>+ server actions"]
        mcp["/api/mcp<br/>servidor MCP"]
    end

    subgraph Supabase
        auth["Auth (GitHub)"]
        db[("Postgres + RLS")]
        storage["Storage (CVs)"]
    end

    claude["Claude API<br/>Haiku: notas · Sonnet: carta, CV e pesquisa<br/>+ busca na web (roda na Anthropic)"]

    cron --> ingest & match & demo
    ingest --> gupy & greenhouse
    ingest --> db
    match --> claude
    match --> db
    demo --> db
    pages --> auth & db & storage
    pages --> claude
    pages --> github
    mcp --> db
    user(("Você")) --> pages
    assistente(("Claude / cliente MCP")) --> mcp
```

**O caminho de uma vaga:**

1. **Ingestão.** Os adapters buscam as vagas e gravam em `jobs` com upsert. As skills são extraídas da descrição sem IA, usando um dicionário com sinônimos. Vagas adicionadas à mão entram na mesma tabela, visíveis só para quem as adicionou.
2. **Pré-filtro.** Também sem IA: descarta vagas sênior ou pleno e as que não têm nada a ver com seus cargos, suas skills ou o modelo de trabalho que você prefere.
3. **Nota com IA.** Só as vagas que sobraram vão para o Claude Haiku, que devolve nota, motivos e skills que faltam. A resposta é validada com Zod.
4. **Sob demanda.** Carta, análise do CV, pesquisa da vaga e CV para a vaga usam o Claude Sonnet e só rodam quando você clica.

### Decisões técnicas

- **Pré-filtro antes da IA.** A maior parte das vagas é descartada por regras simples e grátis. A IA só vê o que tem chance, e cada execução tem um teto (`MAX_SCORES_PER_RUN`).
- **Toda saída de IA é validada com Zod.** O modelo responde num formato JSON definido por um schema Zod. Se a resposta não bate com o schema, o app tenta mais uma vez e depois mostra um erro claro, em vez de quebrar a tela ou salvar lixo. As entradas das rotas e das server actions também passam por Zod.
- **Modelo certo para cada tarefa.** O Haiku dá as notas, porque é rápido, barato e roda em lote. O Sonnet escreve os textos que a pessoa vai ler e mandar.
- **Honestidade no CV.** O prompt proíbe inventar empresa, cargo, data, número ou skill. Depois, uma checagem sem IA compara as skills do CV gerado com as fontes (seu CV, seu perfil, o README e a sua nota) e avisa o que não tem origem.
- **Busca na web sem scraping.** A pesquisa da vaga usa a ferramenta oficial de busca da API da Anthropic, que roda nos servidores dela: o nosso servidor não abre nenhuma página. As fontes aparecem como links. O README do projeto vem da API oficial do GitHub.
- **Limites de custo por usuário.** Cada chamada à IA fica registrada em `ai_requests`, e o limite é uma contagem nessa tabela, conferida antes da chamada:

  | O quê | Limite | Variável |
  | --- | --- | --- |
  | Vagas avaliadas por rodada | 30 | `MAX_SCORES_PER_RUN` |
  | Botão "Calcular notas agora" | 1 a cada 10 min | — |
  | Cartas de apresentação | 20 por dia | — |
  | Análises do CV | 5 por dia | — |
  | Vagas adicionadas à mão | 20 por dia | `MAX_MANUAL_ADDS_PER_DAY` |
  | Pesquisas da vaga (web / colada) | 3 / 10 por dia | `MAX_WEB_RESEARCH_PER_DAY` / `MAX_PASTED_RESEARCH_PER_DAY` |
  | CVs para a vaga | 5 por dia | `MAX_TAILORED_CV_PER_DAY` |

- **RLS no Postgres e filtro no código.** Cada tabela com dados pessoais tem Row Level Security: pelo Supabase, o próprio banco só devolve as linhas do usuário logado. O servidor usa o Drizzle, que ignora o RLS, então as server actions também filtram por `user_id` e nunca confiam em ids vindos do navegador. Um recurso de outra pessoa responde "não encontrado", nunca "proibido".
- **Adapters resistentes a falhas.** Cada fonte tem timeout, retry simples e no máximo 1 requisição por segundo. Se uma fonte cai, as outras continuam.
- **Cache da tela Mercado.** As estatísticas de skills ficam em cache (`"use cache"` do Next.js) e são invalidadas pela tag quando a ingestão traz vagas novas.
- **Modo demo seguro.** O botão "Ver demo sem cadastro" entra numa conta fictícia compartilhada. Para visitantes, a IA e a edição de perfil ficam bloqueadas no servidor, não só escondidas na tela. O kanban continua livre, e os dados voltam ao normal todo dia pelo mesmo cron. As cartas do demo foram geradas uma vez e são reaproveitadas, então o reset não custa nada.
- **Token do MCP guardado como hash.** O banco só tem o SHA-256 do token. Se ele vazar, ninguém consegue usar os tokens.

### Stack

Next.js 16 (App Router, server actions) · TypeScript strict · Tailwind CSS + shadcn/ui · Supabase (Postgres, Auth, Storage) · Drizzle ORM · Zod · Anthropic SDK · MCP SDK · Vitest · Playwright · Vercel · GitHub Actions

### Rode a sua instância

A instância pública está com novos cadastros fechados, porque toda a IA roda na chave da Anthropic do projeto (veja [`docs/obs/acesso-e-custos.md`](docs/obs/acesso-e-custos.md)). Para usar de verdade, suba a sua. Tudo cabe nos planos grátis do Supabase, da Vercel e do GitHub; o único custo é o uso da API da Anthropic.

Requer Node 24+.

#### 1. Supabase

1. Crie um projeto no [Supabase](https://supabase.com).
2. Em **Project Settings → API**, copie a URL e a publishable key.
3. Em **Connect → Transaction pooler** (porta 6543), copie a connection string do Postgres.

#### 2. Login com GitHub

O app só tem login pelo GitHub. Crie um OAuth App no GitHub e ative o provedor no Supabase. O passo a passo está em [`docs/obs/login-github-oauth.md`](docs/obs/login-github-oauth.md#2-configuração-feita-fora-do-código-uma-vez-só). Em **Authentication → URL Configuration**, cadastre `http://localhost:3000/**` e a URL do seu deploy.

#### 3. Rodando localmente

```bash
npm install
cp .env.example .env.local   # preencha as variáveis (cada uma tem um comentário explicando)
npm run db:migrate           # cria as tabelas, as políticas de RLS e o bucket de CVs
npm run dev                  # http://localhost:3000
```

Para ter vagas no banco, chame a ingestão e depois o match. Os dois pedem o `CRON_SECRET` do `.env.local`:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/ingest
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/match
```

As empresas do Greenhouse ficam em [`src/config/companies.ts`](src/config/companies.ts). Edite a lista para acompanhar as empresas que você quiser.

#### 4. Deploy na Vercel

Importe o repositório na [Vercel](https://vercel.com) e cadastre as mesmas variáveis do `.env.local`. Depois, coloque a URL do deploy nas Redirect URLs do Supabase.

#### 5. Cron diário (GitHub Actions)

O workflow [`.github/workflows/ingest.yml`](.github/workflows/ingest.yml) chama a ingestão, o match e o reset do demo todo dia às 9h (Brasília). No seu repositório, em **Settings → Secrets and variables → Actions**:

- **Secret** `CRON_SECRET`: o mesmo valor do `.env.local`/Vercel;
- **Variable** `APP_URL`: a URL do seu deploy, sem barra no final (ex.: `https://meu-vagas.vercel.app`).

#### 6. Modo demo (opcional)

1. No Supabase, em **Authentication → Users → Add user**, crie o usuário demo e marque **Auto Confirm**.
2. Coloque o e-mail e a senha em `DEMO_EMAIL` e `DEMO_PASSWORD` no `.env.local`.
3. Com o `npm run dev` rodando, execute `npm run demo:seed`. Na primeira vez ele chama a IA (notas, análise do CV e 2 cartas), então leva alguns minutos. Nas próximas vezes ele só restaura os dados.

### Scripts

| Comando                                      | O que faz                                                                                                   |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                | Servidor de desenvolvimento                                                                                 |
| `npm run build`                              | Build de produção                                                                                           |
| `npm run lint`                               | ESLint                                                                                                      |
| `npm run typecheck`                          | Gera os tipos de rotas do Next e roda o `tsc`                                                               |
| `npm test`                                   | Testes unitários (Vitest): adapters com fixtures, pré-filtro, parse das respostas da IA, lacunas de skills… |
| `npm run test:e2e`                           | Testes ponta a ponta (Playwright) no modo demo. Precisa do demo criado.                                     |
| `npm run db:generate` / `npm run db:migrate` | Gera e aplica as migrations do Drizzle                                                                      |
| `npm run demo:seed`                          | Cria ou restaura os dados do modo demo                                                                      |
| `npm run demo:gif`                           | Grava de novo o GIF deste README (Playwright + ffmpeg)                                                      |

## Licença

[MIT](LICENSE): use, modifique e distribua à vontade, mantendo o aviso de copyright.
