# SPEC — Vagas Copilot

> Nome provisório. Troque à vontade (e atualize o CLAUDE.md junto).

## 1. Visão

Um webapp que **busca vagas de dev compatíveis com o meu perfil**, **ranqueia por aderência usando IA**, **gera material de candidatura personalizado** (resumo do porquê eu encaixo + carta curta) e **acompanha minhas candidaturas** num quadro kanban.

### Por que "copiloto" e não "robô que aplica sozinho"

Aplicação 100% automática não é viável de forma legítima:

- **LinkedIn** proíbe automação/scraping nos termos de uso → risco real de banir a conta.
- **Greenhouse** tem API pública de leitura, mas o endpoint de candidatura exige a chave da própria empresa.
- **Gupy** não oferece API de candidatura para candidatos.

Então o app faz tudo **até o clique final**: encontra, filtra, ranqueia, prepara o texto e abre a vaga já com tudo pronto. Eu aplico em 1 minuto e o app registra. Isso é mais honesto, não quebra, e é um ótimo argumento técnico na entrevista ("pesquisei as APIs e desenhei respeitando os limites delas").

## 2. Usuário-alvo

Eu (dev júnior). Multiusuário via login, mas o foco é um usuário só. Haverá um **modo demo** com dados de exemplo para recrutadores verem sem criar conta.

## 3. Escopo

### MVP (obrigatório)
1. **Login** (GitHub OAuth via Supabase Auth).
2. **Perfil**: cargo desejado, senioridade (estágio/júnior), stacks, cidades, preferência (remoto/híbrido/presencial), upload do CV em PDF → texto extraído e salvo.
3. **Ingestão de vagas** de fontes com API pública (ver §5), rodando 1x por dia.
4. **Filtro + match**: filtro barato por palavra-chave/senioridade, depois IA dá nota 0–100 com motivos e skills faltando.
5. **Lista de vagas** ordenada por nota, com filtros (fonte, remoto, nota mínima).
6. **Tracker kanban**: Salva → Aplicada → Entrevista → Oferta / Rejeitada.
7. **Gerar carta/resumo** personalizado para uma vaga (botão, sob demanda).
8. **Lacunas de skills do mercado** (`/mercado`): quais skills mais aparecem nas vagas da minha área, em quantas % das vagas, e quais eu não tenho. Calculado por contagem, **sem IA**. Destaca as 3 skills que mais "destravariam" vagas se eu aprendesse.
9. **Análise do CV**: nota 0–100 com detalhamento em **Experiência, Tecnologias e Resultados** + 3 dicas concretas de reescrita. Roda uma vez por upload de CV.
10. **Filtro nacional / internacional**: separa empresas brasileiras de empresas de fora que contratam no Brasil.
11. **Modo demo** com seed de vagas e perfil fictício.
12. **Deploy** público + README caprichado.

### Depois do MVP (opcional)
- **Servidor MCP**: expõe as ferramentas `buscar_vagas`, `listar_candidaturas` e `lacunas_de_skills` para o Claude/ChatGPT consultarem o app em linguagem natural ("quais vagas novas acima de 80 saíram hoje?"). Autenticado por token pessoal gerado em `/perfil`.
- Selo **"nova"** nas vagas que chegaram desde a última visita.
- Alerta diário por e-mail com as top 5 vagas novas (Resend).
- Mais fontes (Lever, Ashby).
- Dashboard: candidaturas por semana, taxa de resposta.
- Sugestão de ajustes no CV por vaga.

### Fora de escopo
- Candidatura automática em qualquer plataforma.
- Scraping de LinkedIn, Indeed ou qualquer site que proíba nos termos.
- App mobile.

## 4. Stack

| Camada | Escolha | Motivo |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Front e back no mesmo repo, deploy trivial |
| UI | Tailwind CSS + shadcn/ui | Rápido e bonito sem designer |
| Banco + Auth + Storage | **Supabase** (Postgres) | Free tier, auth pronto, guarda o PDF do CV |
| ORM | Drizzle ORM | Tipado, migrations simples |
| Validação | Zod | Validar entrada de API e saída da IA |
| IA | Anthropic API (modelo Haiku para nota, Sonnet para carta) | Saída em JSON estruturado |
| PDF → texto | `unpdf` | Funciona em ambiente serverless |
| Agendamento | GitHub Actions (cron) chamando rota protegida | Grátis e visível no repo |
| Testes | Vitest (unidade) + Playwright (1–2 fluxos e2e) | |
| CI | GitHub Actions: lint + typecheck + testes em todo PR | |
| Deploy | **Vercel** | Conecta no GitHub, preview por PR |

## 5. Fontes de vagas

Cada fonte é um **adapter** que implementa a mesma interface e devolve vagas normalizadas.

```ts
interface JobSource {
  name: 'gupy' | 'greenhouse' | 'lever';
  fetchJobs(query: SearchQuery): Promise<NormalizedJob[]>;
}
```

| Fonte | Endpoint | Observações |
|---|---|---|
| **Gupy** | `GET https://portal.gupy.io/api/job-search/jobs?jobName=...&offset=...&limit=100` | Não oficial (é a API que o portal usa). O endpoint antigo (`portal.api.gupy.io/api/v1/jobs`) passou a dar 404 em 2026-12. `jobName` obrigatório. Paginação por offset. Sem salário/senioridade. Fazer no máx. 1 req/s, tratar falha sem derrubar o job. |
| **Greenhouse** | `GET https://boards-api.greenhouse.io/v1/boards/{token}/jobs?content=true` | Oficial e sem chave para leitura. Precisa de uma lista de empresas (tokens) num arquivo de config. |
| **Lever** (pós-MVP) | `GET https://api.lever.co/v0/postings/{empresa}?mode=json` | Mesma lógica: lista de empresas. |

Lista inicial de empresas Greenhouse/Lever: `src/config/companies.ts` (ex.: empresas que contratam no Brasil ou remoto LATAM).

## 6. Modelo de dados

```
profiles
  id (uuid, = auth.users.id)
  full_name, headline
  seniority          enum('estagio','junior')
  target_roles       text[]     -- ex: ['desenvolvedor', 'frontend', 'backend']
  skills             text[]
  locations          text[]
  workplace_pref     enum('remoto','hibrido','presencial','qualquer')
  cv_text            text
  cv_path            text       -- Supabase Storage
  cv_analysis        jsonb      -- { score, experiencia, tecnologias, resultados, dicas[] }
  cv_analyzed_at     timestamptz
  is_demo            boolean
  created_at, updated_at

jobs
  id (uuid)
  source             enum('gupy','greenhouse','lever')
  external_id        text
  title, company, location
  workplace_type     text
  description        text
  url                text
  published_at       timestamptz
  skills             text[]     -- skills normalizadas extraídas da descrição (§7.1)
  area               text       -- 'frontend' | 'backend' | 'fullstack' | 'dados' | 'mobile' | 'outra'
  is_international   boolean    -- empresa de fora contratando no Brasil
  content_hash       text       -- evita reprocessar
  fetched_at         timestamptz
  UNIQUE(source, external_id)

job_matches
  id, user_id, job_id
  score              int (0–100)
  reasons            jsonb      -- ["Usa React e TS, que estão no seu perfil", ...]
  missing_skills     text[]
  model              text
  created_at
  UNIQUE(user_id, job_id)

applications
  id, user_id, job_id
  status             enum('salva','aplicada','entrevista','oferta','rejeitada')
  applied_at         timestamptz
  cover_letter       text
  notes              text
  updated_at
```

Row Level Security ligado: cada usuário só lê/escreve o que é dele. `jobs` é leitura pública.

## 7. Pipeline de match

1. **Ingestão** (`POST /api/cron/ingest`, protegido por `CRON_SECRET`): roda os adapters, faz upsert em `jobs`.
2. **Pré-filtro** (sem IA, barato): título/descrição contém algum `target_role` ou skill; descarta se tiver "sênior", "pleno", "sr", "especialista" no título; respeita `workplace_pref`.
3. **Score com IA** só nas vagas que passaram e ainda não têm `job_matches` (limite de N por execução para controlar custo).
   - Prompt recebe: resumo do perfil + `cv_text` (truncado) + vaga (truncada).
   - Saída obrigatória em JSON validado com Zod: `{ score, reasons[3], missing_skills[] }`.
   - Se a validação falhar: 1 retry, depois loga e pula.
4. **Carta** é gerada só quando eu clico (não em lote).

### 7.1 Extração de skills (sem IA)
- Dicionário em `src/config/skills.ts`: cada skill com nome canônico e sinônimos (`{ name: 'React', aliases: ['react.js', 'reactjs'] }`).
- Na ingestão, a descrição é normalizada (minúsculas, sem acento, sem HTML) e casada com o dicionário via regex com limite de palavra → `jobs.skills`.
- `area` é inferida do título com regras simples (contém "front" → frontend etc.).
- `is_international`: Gupy = `false`; Greenhouse/Lever vem do campo `international` de cada empresa em `src/config/companies.ts`.

### 7.2 Lacunas de skills
- Consulta SQL: para as vagas da minha `area` e senioridade nos últimos 30 dias, conta em quantas vagas cada skill aparece → `% das vagas`.
- Cruza com `profiles.skills`: marca "você tem" / "falta".
- "Destrava": para cada skill que falta, quantas vagas teriam passado do pré-filtro/nota mínima se eu tivesse ela (aproximação: vagas onde ela é a única skill do topo ausente).
- Resultado cacheado por 24h (recalcula depois da ingestão).

### 7.3 Análise do CV
- Disparada ao enviar ou trocar o CV. Um prompt com o `cv_text`, saída JSON validada com Zod: `{ score, experiencia, tecnologias, resultados, dicas: [{ antes, depois, motivo }] }`.
- Rubrica fixa no prompt (ex.: "Resultados" mede se os projetos citam impacto, números, usuários) para a nota ser estável entre execuções.

## 8. Telas

| Rota | Conteúdo |
|---|---|
| `/` | Landing curta: o que é, GIF, botões "Entrar com GitHub" e "Ver demo" |
| `/onboarding` | Formulário de perfil + upload do CV |
| `/vagas` | Lista ranqueada, filtros, card com nota/motivos, botões "Salvar" e "Abrir vaga" |
| `/vagas/[id]` | Detalhe, motivos do match, skills faltando, "Gerar carta", "Marquei como aplicada" |
| `/candidaturas` | Kanban arrastável por status |
| `/mercado` | Lacunas de skills: ranking das skills mais pedidas, o que falta, top 3 para estudar, divisão nacional/internacional |
| `/perfil` | Editar perfil, trocar CV e ver a análise do CV (nota + detalhamento + dicas) |

## 9. Requisitos não funcionais

- Nenhuma chave no código; tudo em `.env` (e `.env.example` no repo).
- Rotas de cron e IA com rate limit simples.
- Custo de IA limitado por execução (`MAX_SCORES_PER_RUN`).
- Lighthouse > 90 em acessibilidade na landing.
- Tratamento de erro visível (toast) e estados vazios em todas as listas.

## 10. Fases de construção

Cada fase = 1 branch + 1 PR + deploy de preview funcionando. **Só passa para a próxima quando a anterior está no ar.**

| Fase | Entrega | Pronto quando… |
|---|---|---|
| **0. Esqueleto** | Next + TS + Tailwind + shadcn, CI, deploy na Vercel | URL pública mostrando "olá" e CI verde |
| **1. Auth + Perfil** | Supabase, login GitHub, onboarding, upload CV → texto | Consigo logar, preencher perfil e ver o texto do CV salvo |
| **2. Ingestão** | Adapters Gupy + Greenhouse, tabela `jobs`, extração de skills/área/internacional, rota de cron, Action agendada | Banco recebe vagas novas todo dia sozinho, já com `skills` preenchidas |
| **3. Match** | Pré-filtro + score com IA + `/vagas` com filtro nacional/internacional | Vejo vagas ordenadas por nota com motivos |
| **4. Tracker + Carta** | Kanban, status, geração de carta | Fluxo completo: achar → gerar carta → aplicar → mover no kanban |
| **5. Insights** | `/mercado` (lacunas de skills) + análise do CV em `/perfil` | Sei quais 3 skills estudar e qual a nota do meu CV, com dicas |
| **6. Vitrine** | Modo demo, seed, README com GIF, testes e2e, polimento | Recrutador abre o link e entende tudo em 30s |
| **7. MCP** (pós-MVP) | Servidor MCP com token pessoal | Pergunto ao Claude "vagas novas acima de 80?" e ele responde com dados do app |

## 11. Critérios de "pronto para o CV"

- [ ] Link público funcionando + modo demo
- [ ] README com: GIF, problema, arquitetura (diagrama), decisões técnicas, como rodar localmente
- [ ] CI verde com testes
- [ ] Histórico de commits limpo e PRs por fase
- [ ] Eu consigo explicar cada parte do código sem abrir o Claude
