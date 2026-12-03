# Vagas Copilot

Assistente de busca de vagas para devs em início de carreira. Ele busca vagas de estágio e júnior todo dia, dá uma nota de 0 a 100 para cada vaga com IA (com os motivos), gera uma carta de apresentação, acompanha as candidaturas num kanban e mostra quais skills estudar.

**🔗 No ar:** <https://vagas-copilot.vercel.app> · clique em **Ver demo** para entrar sem criar conta.

![Passeio pelo modo demo: lista de vagas com nota, carta de apresentação, kanban, mercado e análise do CV](public/demo.gif)

## O problema

Procurar a primeira vaga em tecnologia significa abrir dezenas de anúncios por dia, ler cada descrição para descobrir que a vaga é para sênior, e escrever cartas do zero. É fácil perder a conta de onde já se candidatou.

O Vagas Copilot faz tudo **até o clique final**: encontra, filtra, ranqueia, prepara o texto e abre a vaga. **Quem se candidata é sempre você.** Ele não aplica sozinho, e não é por falta de vontade:

- o **LinkedIn** proíbe automação e scraping nos termos de uso (risco de banir a conta);
- o **Greenhouse** tem API pública de leitura, mas o envio de candidatura exige a chave da empresa;
- a **Gupy** não oferece API de candidatura para candidatos.

Por isso as fontes são só APIs públicas de leitura (Gupy e Greenhouse).

## O que dá para fazer

| Tela             | O quê                                                                                                                                                                 |
| ---------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Vagas**        | Vagas ordenadas pela nota de aderência ao seu perfil, com 3 motivos e as skills que faltam. Filtros por origem (nacional/internacional), modelo, fonte e nota mínima. |
| **Detalhe**      | Gera um resumo de "por que você encaixa" e uma carta curta, que você pode editar e copiar.                                                                            |
| **Candidaturas** | Kanban (salva → aplicada → entrevista → oferta / rejeitada) com arrastar e soltar e notas pessoais.                                                                   |
| **Mercado**      | As skills mais pedidas nas vagas da sua área nos últimos 30 dias, quais você tem e as 3 que mais valem estudar.                                                       |
| **Perfil**       | Upload do CV em PDF e análise com IA: nota em experiência, tecnologias e resultados, mais dicas de reescrita no formato antes → depois.                               |

## Arquitetura

```mermaid
flowchart LR
    subgraph GH["GitHub Actions (todo dia, 9h)"]
        cron["cron"]
    end

    subgraph Fontes["APIs públicas de vagas"]
        gupy["Gupy"]
        greenhouse["Greenhouse"]
    end

    subgraph Vercel["Next.js na Vercel"]
        ingest["/api/cron/ingest<br/>adapters + extração de skills"]
        match["/api/cron/match<br/>pré-filtro + nota com IA"]
        demo["/api/cron/demo<br/>reset do modo demo"]
        pages["Páginas (server components)<br/>+ server actions"]
    end

    subgraph Supabase
        auth["Auth (GitHub)"]
        db[("Postgres + RLS")]
        storage["Storage (CVs)"]
    end

    claude["Claude API<br/>Haiku: notas · Sonnet: carta e CV"]

    cron --> ingest & match & demo
    ingest --> gupy & greenhouse
    ingest --> db
    match --> claude
    match --> db
    demo --> db
    pages --> auth & db & storage
    pages --> claude
    user(("Você")) --> pages
```

**O caminho de uma vaga:**

1. **Ingestão.** Os adapters buscam as vagas e gravam em `jobs` com upsert. As skills são extraídas da descrição sem IA, usando um dicionário com sinônimos.
2. **Pré-filtro.** Também sem IA: descarta vagas sênior ou pleno e as que não têm nada a ver com seus cargos, suas skills ou o modelo de trabalho que você prefere.
3. **Nota com IA.** Só as vagas que sobraram vão para o Claude Haiku, que devolve nota, motivos e skills que faltam. A resposta é validada com Zod.
4. **Carta e análise do CV.** Usam o Claude Sonnet e só rodam quando você clica.

## Decisões técnicas

- **Pré-filtro antes da IA.** A maior parte das vagas é descartada por regras simples e grátis. A IA só vê o que tem chance, e cada execução tem um teto (`MAX_SCORES_PER_RUN`).
- **Toda saída de IA é validada com Zod.** O modelo responde num formato JSON definido por um schema Zod. Se a resposta não bate com o schema, ela é descartada em vez de quebrar a tela. As entradas das rotas e das server actions também passam por Zod.
- **Modelo certo para cada tarefa.** O Haiku dá as notas, porque é rápido, barato e roda em lote. O Sonnet escreve as cartas e analisa o CV, porque são textos que a pessoa vai ler e mandar.
- **Limites de custo por usuário.** São 20 cartas e 5 análises de CV por dia. Cada chamada à IA fica registrada em `ai_requests`, e o limite é uma contagem nessa tabela.
- **RLS no Postgres.** Cada tabela com dados pessoais (perfil, notas, candidaturas) tem Row Level Security: o próprio banco só devolve as linhas do usuário logado. As server actions também filtram por `user_id` e nunca confiam em ids vindos do navegador.
- **Adapters resistentes a falhas.** Cada fonte tem timeout, retry simples e no máximo 1 requisição por segundo. Se uma fonte cai, as outras continuam.
- **Cache da tela Mercado.** As estatísticas de skills ficam em cache (`"use cache"` do Next.js) e são invalidadas pela tag quando a ingestão traz vagas novas.
- **Modo demo seguro.** O botão "Ver demo" entra numa conta fictícia compartilhada. Para visitantes, a IA e a edição de perfil ficam bloqueadas no servidor, não só escondidas na tela. O kanban continua livre, e os dados voltam ao normal todo dia pelo mesmo cron. As cartas do demo foram geradas uma vez e são reaproveitadas, então o reset não custa nada.

## Stack

Next.js 16 (App Router, server actions) · TypeScript strict · Tailwind CSS + shadcn/ui · Supabase (Postgres, Auth, Storage) · Drizzle ORM · Zod · Anthropic SDK · Vitest · Playwright · Vercel · GitHub Actions

## Rodando localmente

Requer Node 24+ e um projeto no [Supabase](https://supabase.com) (o plano grátis serve).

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

### Modo demo

1. No Supabase, em **Authentication → Users → Add user**, crie o usuário demo e marque **Auto Confirm**.
2. Coloque o e-mail e a senha em `DEMO_EMAIL` e `DEMO_PASSWORD` no `.env.local`.
3. Com o `npm run dev` rodando, execute `npm run demo:seed`. Na primeira vez ele chama a IA (notas, análise do CV e 2 cartas), então leva alguns minutos. Nas próximas vezes ele só restaura os dados.

## Scripts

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

A especificação completa, com as fases de construção, está em [`docs/SPEC.md`](docs/SPEC.md).
