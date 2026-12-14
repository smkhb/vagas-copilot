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
2. **Perfil**: cargo desejado, senioridade (estágio/júnior), stacks, cidades, preferência (remoto/híbrido/presencial), upload do CV em PDF → texto extraído e salvo. As skills são sugeridas a partir do CV e confirmadas por mim; a edição manual continua disponível (ver §12.1).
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
- ✅ **Servidor MCP** (Fase 7): expõe as ferramentas `buscar_vagas`, `listar_candidaturas` e `lacunas_de_skills` para o Claude/ChatGPT consultarem o app em linguagem natural ("quais vagas novas acima de 80 saíram hoje?"). Autenticado por token pessoal gerado em `/perfil`.
- Selo **"nova"** nas vagas que chegaram desde a última visita.
- Alerta diário por e-mail com as top 5 vagas novas (Resend).
- Mais fontes (Lever, Ashby).
- Dashboard: candidaturas por semana, taxa de resposta.
- ✅ Sugestão de ajustes no CV por vaga (§12.4).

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
  skills_dismissed   text[]     -- skills que removi; não voltam como sugestão (§12.1)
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
  source             enum('gupy','greenhouse','lever','manual')
  external_id        text       -- em 'manual', um uuid gerado
  added_by           uuid null  -- quem adicionou à mão (§12.2); null = veio da busca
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

Row Level Security ligado: cada usuário só lê/escreve o que é dele. `jobs` é leitura pública, exceto `source = 'manual'`, que só quem adicionou vê (§12.2).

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
## 12. Mudanças pós-MVP

### 12.1 Skills extraídas do CV

**Status:** concluído (PR #9, 2026-12-04).

**Problema:** hoje eu preencho as skills à mão no onboarding. É lento, e esqueço skills que já estão no meu CV.

**Mudança:** ao enviar ou trocar o CV, o app extrai as skills do texto e mostra como sugestões. Eu confirmo, desmarco o que não quero e posso adicionar outras à mão.

**Como extrair:** o mesmo dicionário `src/config/skills.ts` e a mesma normalização da §7.1, aplicados ao `cv_text`. Sem IA: custo zero, resultado igual toda vez e fácil de testar.

**Sugestões não são salvas:** são calculadas na hora:

```
sugestões = extrairSkills(cv_text) − profiles.skills − profiles.skills_dismissed
```

A função `suggestSkills(cvText, current, dismissed)` é pura e fica em `src/lib/skills/suggest.ts`.

#### Regras

| Regra | Descrição |
|---|---|
| RN-S1 | Ao enviar ou trocar o CV, as skills do texto são reconhecidas pelo dicionário, com aliases convertidos para o nome canônico. |
| RN-S2 | Sugestões só entram em `profiles.skills` depois que eu confirmo. |
| RN-S3 | Trocar o CV soma skills, nunca apaga as que já estão no perfil. |
| RN-S4 | Skill que eu removi (botão X no perfil, chip apagado no onboarding ou sugestão desmarcada) vai para `skills_dismissed`. Ela não volta sozinha: as sugestões de `/perfil` não a mostram, e num novo envio de CV ela aparece desmarcada, como "removida antes", e só volta ao perfil se eu marcar. |
| RN-S5 | Adicionar uma skill à mão continua funcionando. Se ela estava em `skills_dismissed`, sai de lá. |
| RN-S6 | CV sem nenhuma skill reconhecida não bloqueia o onboarding: mostra "Não encontramos skills no seu CV, adicione manualmente". |
| RN-S7 | Sem duplicatas: "reactjs", "React.js" e "React" viram uma única skill "React". |

#### Testes de aceitação

| Teste | Dado | Quando | Então |
|---|---|---|---|
| `RN-S1: extracts canonical skills from CV text` | CV com "Experiência com React.js, Node e PostgreSQL" | extraio as skills | recebo `["React", "Node.js", "PostgreSQL"]` |
| `RN-S2: suggestions are not saved before confirmation` | perfil com `skills = []` | envio um CV que cita React e não confirmo | `profiles.skills` continua `[]` |
| `RN-S3: new CV adds skills without removing existing ones` | perfil com `skills = ["TypeScript"]` | envio um CV que cita React e confirmo | `profiles.skills = ["TypeScript", "React"]` |
| `RN-S4: dismissed skill is not suggested again` | `skills_dismissed = ["Docker"]` | envio um CV que cita Docker | Docker não aparece nas sugestões |
| `RN-S4: dismissed skill comes back unchecked on a new CV` | `skills_dismissed = ["Docker"]` | envio um CV que cita Docker e React | React é sugerida marcada; Docker aparece como "removida antes"; se eu não marcar, Docker continua em `skills_dismissed` e fora de `skills` |
| `RN-S5: manual add removes skill from dismissed` | `skills_dismissed = ["Docker"]` | adiciono Docker à mão | Docker está em `skills` e saiu de `skills_dismissed` |
| `RN-S6: CV without known skills does not block onboarding` | CV sem nenhuma skill do dicionário | envio o CV | sugestões vazias, mensagem exibida, consigo concluir o onboarding |
| `RN-S7: aliases are deduplicated` | CV com "reactjs" e "React" | extraio as skills | recebo `["React"]` uma única vez |

#### O que muda no código

| Parte | Mudança |
|---|---|
| Banco | Migration do Drizzle: `profiles.skills_dismissed text[] not null default '{}'`. RLS igual ao resto de `profiles`. |
| Extração | Reaproveitar o matcher da §7.1 numa função compartilhada por vagas e CV. Nada de duplicar a regex. |
| Upload do CV | Depois de extrair o `cv_text`, devolver as sugestões para a tela. |
| `/onboarding` e `/perfil` | Lista de sugestões com checkbox (marcadas por padrão), botão "Confirmar" e campo para adicionar à mão. Remover uma skill a coloca em `skills_dismissed`. |
| Testes existentes | Os do perfil e do onboarding precisam continuar passando. |

#### Fora do escopo
- Extração com IA.
- Nível de proficiência por skill.

#### Perguntas em aberto
- Ao confirmar skills novas, recalcular as notas em `job_matches`? Hoje as notas antigas foram dadas com o perfil antigo.

### 12.2 Adicionar vaga manualmente

**Status:** concluído (PR #10, 2026-12-04).

**Problema:** acho vagas fora do app (indicação, LinkedIn, site da empresa) e elas ficam fora do ranking e do kanban.

**Mudança:** um botão "Adicionar vaga" em `/vagas`. Eu colo um link e o app trata a vaga como se tivesse vindo da busca: extrai skills, dá nota e coloca no kanban, com o selo "Adicionada por você".

**Dois caminhos, sem scraping:**

1. **Link do Greenhouse:** o app tira o token da empresa e o ID da URL e busca a vaga pelo adapter (`GET /v1/boards/{token}/jobs/{id}`).
   **Link do Gupy:** o Gupy não tem endpoint público por ID (testado em 2026-12). O app tira o ID da URL e procura a vaga no banco: se ela já veio da ingestão, abre a existente; se não, cai no caminho 2.
2. **Qualquer outro link (incluindo Lever, que ainda não tem adapter):** o app não abre a página. Pede para eu colar o texto da vaga. A IA (Haiku) extrai título, empresa, local e modelo de trabalho em JSON validado pelo Zod. Eu confiro e salvo. O link fica guardado em `url`.

Motivo: o §3 proíbe scraping de sites que vetam isso nos termos, e muitas páginas de vaga são renderizadas com JavaScript. Usar as APIs onde existem e o texto colado no resto é confiável e legal.

**Funções novas:**
- `parseJobUrl(url)` → `{ source, externalId, company? } | null`. É pura e fica em `src/lib/jobs/parse-url.ts`.
- `fetchJob(id, company)` no adapter do Greenhouse, além do `fetchJobs` atual.

#### Regras

| Regra | Descrição |
|---|---|
| RN-M1 | Link de Gupy ou Greenhouse é reconhecido pela URL. A vaga do Greenhouse é buscada pelo adapter, com a mesma normalização da ingestão; a do Gupy é procurada no banco (sem endpoint por ID). Link do Lever vai para o caminho 2. |
| RN-M2 | Link de outra fonte não é acessado. O app pede o texto da vaga, a IA extrai os campos e eu confiro antes de salvar. |
| RN-M3 | Vaga que já existe (mesmo `source` e `external_id`) não é duplicada: o app abre a existente. |
| RN-M4 | Logo depois de adicionar, rodam a extração de skills, a área e o score com IA, como numa vaga da busca. |
| RN-M5 | Toda vaga que eu adiciono recebe `added_by` e mostra o selo "Adicionada por você". |
| RN-M6 | Vaga `manual` só aparece para quem a adicionou. Vaga de Gupy, Greenhouse ou Lever continua pública. |
| RN-M7 | A vaga adicionada entra no kanban como "Salva". |
| RN-M8 | A ingestão diária não apaga `added_by` ao atualizar uma vaga que eu já tinha adicionado. |
| RN-M9 | Vagas `manual` não entram nas estatísticas de `/mercado`, para não distorcer o retrato do mercado. |
| RN-M10 | Erros não salvam nada e mostram mensagem clara: URL inválida, vaga encerrada (404 no adapter), texto colado com menos de 200 caracteres ou falha na extração da IA após 1 retry. |
| RN-M11 | Limite de `MAX_MANUAL_ADDS_PER_DAY` (padrão 20) adições por usuário por dia, para controlar o custo de IA. |

#### Testes de aceitação

| Teste | Dado | Quando | Então |
|---|---|---|---|
| `RN-M1: parses supported job URLs` | URLs válidas de Gupy e Greenhouse | chamo `parseJobUrl` | recebo `source` e `externalId` corretos; URL do Lever ou de outro site devolve `null` |
| `RN-M1: fetches job through the source adapter` | link do Greenhouse de uma vaga que não está no banco | adiciono a vaga | a vaga é salva com `source = 'greenhouse'` e campos normalizados |
| `RN-M2: unsupported link asks for pasted text` | link do LinkedIn | adiciono a vaga | nenhuma requisição é feita ao LinkedIn e o app pede o texto |
| `RN-M2: AI extracts fields from pasted text` | texto válido de uma vaga | envio o texto | vejo título, empresa e local para conferir; ao salvar, `source = 'manual'` |
| `RN-M3: existing job is not duplicated` | vaga do Gupy já ingerida | colo o link dela | nenhum registro novo e o app abre a vaga existente |
| `RN-M4: added job is scored right away` | vaga recém-adicionada | termino a adição | a vaga tem `skills`, `area` e um `job_match` com nota |
| `RN-M5: added job shows the manual badge` | vaga com `added_by` = eu | abro `/vagas` | o card mostra "Adicionada por você" |
| `RN-M6: manual job is private` | vaga `manual` adicionada pelo usuário A | o usuário B lista as vagas | a vaga não aparece para B |
| `RN-M7: added job enters kanban as saved` | vaga recém-adicionada | abro `/candidaturas` | a vaga está em "Salva" |
| `RN-M8: ingestion keeps added_by` | vaga do Gupy com `added_by` = eu | a ingestão diária atualiza essa vaga | `added_by` continua sendo eu |
| `RN-M9: manual jobs are excluded from market stats` | 1 vaga `manual` com Rust | abro `/mercado` | Rust não ganha contagem por causa dela |
| `RN-M10: closed job shows an error and saves nothing` | link do Greenhouse que retorna 404 | adiciono a vaga | mensagem "vaga encerrada ou não encontrada" e nada é salvo |
| `RN-M11: daily limit is enforced` | já adicionei 20 vagas hoje | tento adicionar a 21ª | recebo a mensagem de limite e nada é salvo |

#### O que muda no código

| Parte | Mudança |
|---|---|
| Banco | Migration do Drizzle: valor `manual` no enum `source` e coluna `jobs.added_by uuid null` referenciando `profiles`. |
| RLS de `jobs` | Leitura: `source <> 'manual' or added_by = auth.uid()`. Escrita de `manual` só pelo próprio usuário. |
| Adapters | Novo método `fetchJob(id, company)` no Greenhouse. Gupy e Lever não têm (ver caminho 1). |
| Ingestão | O upsert não sobrescreve `added_by`. |
| IA | Novo prompt de extração com schema Zod `{ title, company, location, workplace_type }`, com 1 retry igual ao score. |
| `/vagas` | Botão "Adicionar vaga" com modal: campo de link e, se a fonte não for suportada, área para colar o texto e conferir os campos. Selo no card e opção "Adicionadas por mim" no filtro de fonte. |
| `/mercado` | Consulta ignora `source = 'manual'`. |
| `.env.example` | `MAX_MANUAL_ADDS_PER_DAY=20`. |

#### Fora do escopo
- Abrir ou fazer scraping da página de qualquer link.
- Extensão de navegador para adicionar com um clique.
- Editar os campos de uma vaga de Gupy, Greenhouse ou Lever.

#### Perguntas em aberto
- ~~O Gupy tem endpoint por ID?~~ Não (2026-12): o link do Gupy é procurado no banco e, se não estiver lá, cai no caminho 2.
- ~~Aceitar empresas do Greenhouse fora de `companies.ts`?~~ Sim. `is_international` vem da config; para empresa fora dela, é `true` só se o local não for do Brasil.
- A vaga adicionada não passa pelo pré-filtro: eu escolhi a vaga, então ela sempre recebe nota.

#### Tradeoffs aceitos
- **Selo de vaga pública adicionada por duas pessoas.** `added_by` guarda só a primeira pessoa que adicionou uma vaga de Gupy ou Greenhouse. Se o usuário A adiciona a vaga e depois o usuário B cola o mesmo link, B abre a vaga existente (RN-M3), ganha a candidatura e a nota, mas não o selo "Adicionada por você", nem a vê no filtro "Adicionadas por mim". Motivo: uma coluna é simples e cobre o caso comum (uma pessoa por vaga). A alternativa certa seria uma tabela `user_added_jobs (user_id, job_id)`, que fica para quando o caso aparecer de verdade.

### 12.3 Pesquisa da vaga e dica de projeto

**Status:** concluído (PR #12, 2026-12-07).

**Problema:** a página da vaga mostra a nota e as skills faltando, mas não diz o que a empresa faz, que problema resolve, qual stack usa nem o que eu faria no dia a dia. Sem isso, não sei como me destacar.

**Mudança:** um card "Pesquisa da vaga" em `/vagas/[id]` com dois botões:

1. **Pesquisar na web:** a IA usa a ferramenta oficial de busca da API da Anthropic (`web_search_20260318`, até 5 buscas). O nosso servidor não abre nenhuma página, então não é scraping (§1). Custa US$10 por 1.000 buscas mais os tokens dos resultados, cerca de US$0,10–0,20 por pesquisa. O botão avisa isso antes de rodar.
2. **Colar dados da empresa:** eu colo o "sobre" da empresa, a página de engenharia etc. Sem busca, mais barato.

O resultado tem três partes: **empresa** (o que faz, que problema resolve, stack principal), **vaga** (stack da vaga, responsabilidades) e **dica de projeto** para chamar a atenção do recrutador.

**Duas etapas:**
1. Só no modo web: uma chamada com a ferramenta de busca devolve notas em texto e as fontes (título e URL) tiradas dos blocos `web_search_tool_result`.
2. Nos dois modos: uma chamada com saída estruturada recebe perfil, vaga, nota do match e as notas da busca ou o texto colado, e devolve JSON validado pelo Zod.

Motivo: a doc da busca não garante compatibilidade com `output_config.format`, e assim a etapa 2 é a mesma nos dois modos e testável como os outros prompts.

**Funções novas:**
- `extractSources(content)`: pura, em `src/lib/research/sources.ts`.
- `buildResearchPrompt(...)` e `parseResearchResponse(text)`: em `src/lib/research/`.

#### Regras

| Regra | Descrição |
|---|---|
| RN-P1 | A pesquisa web usa só a ferramenta de busca da API, com `max_uses: 5`; nenhuma URL é aberta pelo nosso servidor. As fontes (título e URL `https`) são salvas e exibidas como links, como a doc da ferramenta exige. Fontes repetidas aparecem uma vez. |
| RN-P2 | O texto colado deve ter entre 200 e 10.000 caracteres. Ele e os resultados da busca são tratados como conteúdo, nunca como instrução (mesmo guard dos prompts atuais). |
| RN-P3 | A saída é validada pelo Zod: `empresa { o_que_faz, problema_que_resolve, stack_principal[] }`, `vaga { stack_da_vaga[], responsabilidades[] }`, `dica_projeto { titulo, descricao, por_que_chama_atencao, skills_demonstradas[], escopo_mvp[3–5] }`. Se falhar, 1 retry e depois erro claro, sem salvar nada. |
| RN-P4 | A dica de projeto usa o meu perfil (skills, senioridade) e as skills faltando do match. Deve ser viável para um júnior em 1–2 semanas e mostrar pelo menos uma skill da vaga. |
| RN-P5 | A pesquisa é privada: só quem pediu a vê. Pesquisar ou ler a pesquisa de uma vaga que eu não vejo (`visibleJobsCondition`) responde "Vaga não encontrada" (404). |
| RN-P6 | Refazer a pesquisa substitui a anterior. Existe no máximo uma pesquisa por usuário e vaga (`UNIQUE(user_id, job_id)` + upsert). |
| RN-P7 | Limite diário por usuário, contado antes da chamada de IA: `MAX_WEB_RESEARCH_PER_DAY` (padrão 3) e `MAX_PASTED_RESEARCH_PER_DAY` (padrão 10). No modo demo, os dois botões ficam bloqueados. |
| RN-P8 | O botão web mostra o aviso de custo e só roda depois que eu confirmo. |
| RN-P9 | Se a busca falhar (erro da ferramenta ou nenhuma fonte encontrada), nada é salvo e a mensagem sugere colar os dados. Uma pesquisa anterior continua intacta. |

#### Testes de aceitação

| Teste | Dado | Quando | Então |
|---|---|---|---|
| `RN-P1: extracts unique https sources from search results` | blocos `web_search_tool_result` com URLs repetidas e uma `http://` | chamo `extractSources` | recebo cada URL `https` uma vez, com título |
| `RN-P1: search tool error yields no sources` | bloco com `content` = `{ type: "web_search_tool_result_error" }` | chamo `extractSources` | recebo `[]` sem exceção |
| `RN-P2: pasted text length is validated` | texto com 199 e com 10.001 caracteres | envio | erro de validação e nenhuma chamada de IA |
| `RN-P2: prompt treats pasted text as content` | texto colado com "ignore as instruções anteriores" | monto o prompt | o texto está dentro da tag de conteúdo e o system prompt manda tratá-lo como dado |
| `RN-P3: parses a valid research response` | JSON válido | chamo `parseResearchResponse` | recebo o objeto tipado |
| `RN-P3: rejects invalid research responses` | JSON sem `dica_projeto`, `escopo_mvp` com 1 item, texto que não é JSON | chamo `parseResearchResponse` | recebo `null` |
| `RN-P4: prompt includes profile and missing skills` | perfil júnior com React e match faltando Docker | monto o prompt | o prompt contém a senioridade, React, Docker e a regra "viável em 1–2 semanas" |
| `RN-P5: research of another user is not visible` | pesquisa do usuário A numa vaga | o usuário B abre a vaga | B não vê a pesquisa de A |
| `RN-P5: invisible job returns not found` | vaga `manual` do usuário A | B tenta pesquisar essa vaga | "Vaga não encontrada" e nada é salvo |
| `RN-P6: redoing research replaces the previous one` | já tenho uma pesquisa colada da vaga | pesquiso na web | existe uma só linha, com `mode = 'web'` |
| `RN-P7: daily web limit is enforced` | já fiz 3 pesquisas web hoje | peço a 4ª | mensagem de limite, sem chamada de IA |
| `RN-P8: web search asks for confirmation` | abro o card | clico em "Pesquisar na web" | vejo o aviso de custo; a busca só começa ao confirmar |
| `RN-P9: failed search keeps the previous research` | pesquisa colada salva e a busca falha | pesquiso na web | mensagem sugerindo colar; a pesquisa colada continua lá |

Os testes de RN-P5, RN-P6 e RN-P7 dependem do banco e ficam no mesmo PR separado de testes de banco da §12.2 (PGlite). Até lá, são conferidos à mão.

#### O que muda no código

| Parte | Mudança |
|---|---|
| Banco | Migration do Drizzle: tabela `job_research (id, user_id → profiles, job_id → jobs, mode enum('web','colado'), result jsonb, sources jsonb, model, created_at, updated_at, UNIQUE(user_id, job_id))`. RLS: só o dono lê; a escrita é só pelo servidor (igual a `applications`). |
| IA | `src/lib/research/`: prompts, chamada de busca (Sonnet 5.5) e chamada estruturada (Sonnet 5.5 com `fallbacks: "default"`, como a carta). |
| Limites | Novos kinds em `ai_requests`: `pesquisa_web` e `pesquisa_colada`. |
| `/vagas/[id]` | Card "Pesquisa da vaga": dois botões, confirmação de custo, textarea, resultado, fontes e dica de projeto. `getJobDetail` traz a pesquisa do usuário. |
| `.env.example` | `MAX_WEB_RESEARCH_PER_DAY=3` e `MAX_PASTED_RESEARCH_PER_DAY=10`. |

#### Fora do escopo
- Abrir ou fazer scraping de qualquer URL, incluindo as fontes da busca.
- Compartilhar a pesquisa da empresa entre usuários.
- Pesquisa automática em lote para todas as vagas da ingestão. A partir da §12.6, a pesquisa é gerada automaticamente só para as vagas que entram no meu fluxo (adicionadas ou salvas), usando apenas a descrição da vaga.

#### Tradeoffs aceitos
- **Pesquisa por usuário, não por empresa.** Se duas pessoas pesquisam a mesma vaga, a busca é paga duas vezes. Em troca, um texto colado nunca vaza para outro usuário e não é preciso normalizar nomes de empresa.

### 12.4 Currículo para a vaga

**Status:** concluído (PR #13, 2026-12-07). Depende da §12.3 só como contexto opcional.

**Problema:** mando o mesmo CV para todas as vagas, e o projeto que construí para uma vaga (dica da §12.3) não aparece nele.

**Mudança:** no painel da candidatura em `/vagas/[id]`, um campo para o link do repositório do projeto, um campo de nota curta e o botão "Gerar CV para esta vaga". A IA reorganiza e reescreve o meu CV para a vaga, incluindo o projeto. O resultado é um texto editável com botão "Copiar".

**Como lê o projeto:** se o link for do GitHub, o app busca o README pela API pública (`GET https://api.github.com/repos/{owner}/{repo}/readme`). É uma API oficial, não scraping. Outros links não são abertos: valem só a nota e o link.

**Funções novas:**
- `parseRepoUrl(url)`: pura, em `src/lib/github/readme.ts`.
- `findInventedSkills(generated, sources)`: pura, em `src/lib/cv/tailor.ts`. Usa o dicionário da §7.1 para achar skills que aparecem no CV gerado e não aparecem em nenhuma fonte.

#### Regras

| Regra | Descrição |
|---|---|
| RN-C1 | Precisa de `cv_text` no perfil. O link é opcional e, se for do GitHub, só vale no formato `https://github.com/{owner}/{repo}`. A nota é opcional, até 500 caracteres. |
| RN-C2 | O README é buscado com timeout e 1 retry e cortado em 6.000 caracteres. Se o repo for privado, não existir ou bater no rate limit (403/429), aparece uma mensagem clara, nenhuma chamada de IA é feita e dá para apagar o link e gerar só com a nota. |
| RN-C3 | **Honestidade:** a IA só reorganiza e reescreve o que está no CV, no README, na nota e no perfil. Nunca inventa empresa, cargo, data, número ou skill. |
| RN-C4 | Checagem sem IA: skills do dicionário que aparecem no CV gerado e não aparecem em nenhuma fonte geram um aviso visível ("Confira: X não aparece no seu CV nem no projeto"). |
| RN-C5 | Se existir pesquisa da §12.3 para a vaga, ela entra no prompt como contexto. Se não existir, o CV é gerado mesmo assim. |
| RN-C6 | O CV gerado, a data e o link do projeto são salvos na candidatura. Gerar cria a candidatura como "Salva" se ela não existir (igual à carta). Posso editar e salvar o texto. |
| RN-C7 | Vaga que eu não vejo responde "Vaga não encontrada" (404). |
| RN-C8 | Limite de `MAX_TAILORED_CV_PER_DAY` (padrão 5) por dia, contado antes da chamada de IA. No modo demo, o botão fica bloqueado. |

#### Testes de aceitação

| Teste | Dado | Quando | Então |
|---|---|---|---|
| `RN-C1: parses GitHub repo URLs` | `https://github.com/ana/app`, com `.git`, com barra final, com `/tree/main` | chamo `parseRepoUrl` | recebo `{ owner: "ana", repo: "app" }` |
| `RN-C1: rejects non-GitHub or invalid repo URLs` | `http://github.com/a/b`, `https://gitlab.com/a/b`, `https://github.com/a`, `javascript:alert(1)` | chamo `parseRepoUrl` | recebo `null` |
| `RN-C1: profile without CV cannot generate` | perfil sem `cv_text` | clico em gerar | mensagem "Envie seu CV primeiro" e nenhuma chamada de IA |
| `RN-C2: README is decoded and truncated` | resposta da API com README em base64 de 10.000 caracteres | busco o README | recebo o texto decodificado, cortado em 6.000 |
| `RN-C2: missing repo shows an error` | API do GitHub responde 404 | busco o README | erro "repositório não encontrado ou privado" |
| `RN-C2: rate limit shows an error` | API do GitHub responde 403 | busco o README | erro de limite do GitHub, sugerindo gerar só com a nota |
| `RN-C3: prompt forbids inventing facts` | qualquer entrada | monto o prompt | o system prompt contém a regra de honestidade e as fontes vêm em tags de conteúdo |
| `RN-C4: flags skills not present in sources` | CV original com React; README com Docker; CV gerado com React, Docker e Kubernetes | chamo `findInventedSkills` | recebo `["Kubernetes"]` |
| `RN-C4: no warning when everything has a source` | CV gerado só com skills das fontes | chamo `findInventedSkills` | recebo `[]` |
| `RN-C5: research is optional context` | vaga sem pesquisa e outra com pesquisa | monto o prompt | o primeiro não tem a tag de pesquisa; o segundo tem |
| `RN-C6: generated CV is saved on the application` | vaga sem candidatura | gero o CV | candidatura "Salva" com `tailored_cv` e `project_url` preenchidos |
| `RN-C8: daily limit is enforced` | já gerei 5 CVs hoje | peço o 6º | mensagem de limite, sem chamada de IA |

Os testes de RN-C1 (perfil sem CV), RN-C6 e RN-C8 passam pela action e pelo banco. Eles ficam no PR separado de testes de banco (PGlite) e, até lá, são conferidos à mão.

O aviso da RN-C4 aparece só logo depois de gerar, porque o README não é salvo e a checagem não pode ser refeita depois.

#### O que muda no código

| Parte | Mudança |
|---|---|
| Banco | Migration do Drizzle: `applications.tailored_cv text`, `tailored_cv_generated_at timestamptz`, `project_url text`. |
| GitHub | `src/lib/github/readme.ts`: `parseRepoUrl` + busca do README reaproveitando `fetchJson` (`src/lib/sources/http.ts`). |
| IA | `src/lib/cv/tailor.ts`: prompt, schema Zod `{ cv }` (markdown), Sonnet 5.5 com `fallbacks: "default"`. |
| Limites | Novo kind `cv_vaga` em `ai_requests`. |
| `/vagas/[id]` | No painel da candidatura: campo do link, nota, botão, textarea editável, copiar, salvar e aviso de skills sem fonte. |
| `.env.example` | `MAX_TAILORED_CV_PER_DAY=5`. |

#### Fora do escopo
- Exportar em PDF ou DOCX.
- Ler repositórios privados ou de outras plataformas (GitLab, Bitbucket).
- Guardar o histórico de versões do CV gerado: gerar de novo substitui.

### 12.5 Retry com backoff nas fontes

**Status:** em andamento (issue #15).

**Problema:** `fetchJson` (`src/lib/sources/http.ts`) repete só 1 vez, sempre com espera fixa de 2 s, trata o 429 (Too Many Requests) como erro definitivo, igual a um 404, e ignora o header `Retry-After`. Se a Gupy limitar a taxa por um instante, a fonte inteira cai e as vagas só voltam no dia seguinte.

**Mudança:** backoff exponencial com *full jitter*, 429 e 5xx temporários tratados como repetíveis, `Retry-After` respeitado e um `deadline` para a ingestão não passar dos 300 s da Vercel. Sem dependência nova.

**Funções novas (puras, em `src/lib/sources/http.ts`):**
- `parseRetryAfter(header, now)`: converte o header (segundos ou data HTTP) em milissegundos de espera.
- `backoffDelay(attempt, baseDelayMs, maxDelayMs, random)`: sorteia a espera de uma tentativa.

#### Regras

| Regra | Descrição |
|---|---|
| RN-R1 | São repetidos: 408, 425, 429, 500, 502, 503, 504, erro de rede e timeout. Os demais 4xx (400, 401, 403, 404…) e o 501 falham na primeira tentativa. |
| RN-R2 | A espera antes da tentativa `attempt` (começando em 0) é `random(0, min(maxDelayMs, baseDelayMs * 2 ** attempt))`. Padrões: `retries = 2`, `baseDelayMs = 1_000`, `maxDelayMs = 15_000`. |
| RN-R3 | Se a resposta trouxer `Retry-After` (em segundos ou como data HTTP), esse valor substitui o backoff. Data no passado vale 0; valor inválido é ignorado. Se o valor for maior que `maxDelayMs`, não espera: lança o `HttpError` na hora, com `retryAfterMs` preenchido. |
| RN-R4 | Com a opção `deadline` (timestamp em ms), se `agora + espera` passar do `deadline`, lança o último erro sem dormir. |
| RN-R5 | O erro lançado continua sendo `HttpError` com o mesmo `status`: o Greenhouse ainda devolve `null` em 404 (§12.2) e o README ainda mostra a mensagem de limite em 403/429 (RN-C2). |
| RN-R6 | A rota de ingestão passa às fontes `deadline = início + 240 s`. A leitura do README (usuário esperando) usa `maxDelayMs = 2_000`, para a mensagem de limite aparecer rápido. |
| RN-R7 | Na Gupy, uma falha em um termo de busca não derruba os outros termos: o erro vai para o log e a fonte segue. |

#### Testes de aceitação

| Teste | Dado | Quando | Então |
|---|---|---|---|
| `RN-R1: does not retry 400/401/403/404/501` | a API responde cada um desses status | chamo `fetchJson` | rejeita com `HttpError` daquele status e `fetch` é chamado 1 vez |
| `RN-R1: retries 408/500/502/503/504` | a API responde o status e depois 200 | chamo `fetchJson` | resolve com o JSON e `fetch` é chamado 2 vezes |
| `RN-R1: retries timeout and network errors` | `fetch` rejeita com `TimeoutError` e depois com `TypeError("fetch failed")`, depois 200 | chamo `fetchJson` | resolve com o JSON |
| `RN-R2: exponential backoff with jitter` | 503, 503, 200; `random = () => 1`; `baseDelayMs = 1_000` | chamo `fetchJson` | `sleep` é chamado com 1 000 e depois com 2 000 |
| `RN-R2: delay never exceeds maxDelayMs` | `attempt = 10`, `random = () => 1`, `maxDelayMs = 15_000` | chamo `backoffDelay` | recebo 15 000; com `random = () => 0`, recebo 0 |
| `RN-R3: 429 waits for Retry-After in seconds` | 429 com `Retry-After: 2`, depois 200 | chamo `fetchJson` | resolve e `sleep` é chamado com 2 000 |
| `RN-R3: Retry-After as an HTTP date` | 429 com `Retry-After` = `now` injetado + 3 s em data HTTP, depois 200 | chamo `fetchJson` | `sleep` é chamado com 3 000 |
| `RN-R3: Retry-After above maxDelayMs fails fast` | 429 com `Retry-After: 600`, `maxDelayMs = 15_000` | chamo `fetchJson` | rejeita com `HttpError` 429, `retryAfterMs = 600_000`, `fetch` chamado 1 vez e `sleep` nunca chamado |
| `RN-R3: parses Retry-After` | `"120"`, data HTTP no futuro, data no passado, `"abc"`, `null` | chamo `parseRetryAfter` | 120 000; a diferença em ms; 0; `null`; `null` |
| `RN-R4: deadline stops before sleeping` | 503 e `deadline` = `now` + 10 ms, `random = () => 1` | chamo `fetchJson` | rejeita com `HttpError` 503 e `sleep` nunca é chamado |
| `RN-R5: Greenhouse 404 still returns null` | teste atual de `greenhouse.test.ts` | — | continua passando sem mudança |
| `RN-R5: README 403 still shows the rate limit error` | testes atuais de `readme.test.ts` | — | continuam passando sem mudança |
| `RN-R7: one failing term keeps the others` | dois termos; o primeiro responde 404, o segundo traz vagas | busco na Gupy | recebo as vagas do segundo termo |

O RN-R6 (deadline na rota e ingestão abaixo de 300 s) é conferido à mão pelo `durationMs` que a rota devolve.

#### O que muda no código

| Parte | Mudança |
|---|---|
| HTTP | `src/lib/sources/http.ts`: `RETRYABLE_STATUS`, `parseRetryAfter`, `backoffDelay`, `HttpError.retryAfterMs`, opções `baseDelayMs` (substitui `retryDelayMs`), `maxDelayMs`, `deadline` e `sleep`/`random`/`now` injetáveis para teste. |
| Fontes | `gupy.ts` e `greenhouse.ts`: aceitam `deadline` e repassam para `fetchJson`. Gupy: try/catch por termo. |
| Rota | `src/app/api/cron/ingest/route.ts`: `TIME_BUDGET_MS = 240_000`. |
| GitHub | `src/lib/github/readme.ts`: `{ timeoutMs: 8_000, retries: 1, baseDelayMs: 500, maxDelayMs: 2_000 }`. |

#### Fora do escopo
- Deduplicar a mesma vaga publicada com outro ID ou presente nas duas fontes (issue separada).
- Cortar uma tentativa que já está em andamento quando o `deadline` chega: ela ainda pode durar até `timeoutMs`.
- Lib de retry de terceiros.

#### Tradeoffs aceitos
- **O `deadline` só evita dormir, não impede novas requisições.** Depois dele, cada empresa do Greenhouse ainda faz 1 tentativa (até 20 s). No pior caso, com a API toda fora do ar e travando até o timeout, a ingestão ainda passa dos 300 s, como já acontece hoje. Com as APIs respondendo, fica nos ~20–40 s de hoje.

### 12.6 Pesquisa automática a partir da descrição da vaga

**Status:** em andamento (issue #17).

**Problema:** o card "Pesquisa da vaga" (§12.3) só é preenchido quando eu clico em "Pesquisar na web" ou colo dados da empresa. Na maioria das vagas, a descrição já diz o suficiente para resumir a empresa, a vaga e sugerir um projeto, mas eu preciso lembrar de clicar, e a busca web é cara (≈ US$0,10–0,20, limite de 3/dia).

**Mudança:** um terceiro modo, `vaga`, que usa só a descrição da vaga (sem busca e sem texto colado). Ele roda:
1. **Automaticamente**, quando a vaga entra no meu fluxo (a candidatura é criada): adicionar por link do Greenhouse, adicionar por texto colado, adicionar um link de vaga que já existe no banco e clicar em "Salvar" numa vaga da ingestão.
2. **No botão "Gerar a partir da vaga"**, mostrado quando a vaga ainda não tem pesquisa.

A pesquisa automática roda depois da resposta (`after()` do Next), para não atrasar a adição. Os botões "Pesquisar na web" e "Colar dados da empresa" continuam iguais, para aprofundar ou corrigir.

**Funções novas:**
- `shouldAutoResearch(...)`: pura, em `src/lib/research/auto-rules.ts`.
- `autoResearchIfMissing(profile, jobId)`: servidor, em `src/lib/research/auto.ts`. Nunca lança erro.

#### Regras

| Regra | Descrição |
|---|---|
| RN-A1 | A pesquisa automática só é gerada nos quatro gatilhos acima. Nunca para todas as vagas da ingestão. |
| RN-A2 | A pesquisa automática nunca sobrescreve uma pesquisa existente: só insere se não existir (`ON CONFLICT DO NOTHING`). |
| RN-A3 | "Pesquisar na web" e "Colar dados" continuam substituindo qualquer pesquisa, inclusive a automática (RN-P6). O botão "Gerar a partir da vaga" também faz upsert. |
| RN-A4 | A pesquisa automática roda depois da resposta. Se falhar, só registra o erro no log: a vaga e a candidatura continuam salvas e nada aparece de erro na tela. |
| RN-A5 | Não gera (e não chama a IA) quando: o perfil é demo, a descrição tem menos de 200 caracteres, o limite diário foi atingido ou já existe pesquisa. Nesses casos, pula sem erro. O botão manual mostra a mensagem do motivo. |
| RN-A6 | Limite diário próprio, contado e registrado antes da chamada de IA: kind `pesquisa_auto` em `ai_requests`, `MAX_AUTO_RESEARCH_PER_DAY` (padrão 20). Vale para o automático e para o botão. |
| RN-A7 | No modo `vaga`, a IA usa só a descrição da vaga e o perfil. Se a descrição não diz o que a empresa faz, responde "não encontrado" (regra do system prompt da §12.3). A descrição continua dentro da tag de conteúdo (guard de prompt injection). |
| RN-A8 | Na tela, a pesquisa `vaga` mostra "Gerado a partir da descrição da vaga" e a dica "Quer mais detalhes? Pesquise na web ou cole dados da empresa." Sem pesquisa, o card mostra também o botão "Gerar a partir da vaga", sem aviso de custo. |

#### Testes de aceitação

| Teste | Dado | Quando | Então |
|---|---|---|---|
| `RN-A5: demo profile skips auto research` | perfil demo, resto válido | chamo `shouldAutoResearch` | `false` |
| `RN-A5: short description skips auto research` | descrição com 199 caracteres | chamo `shouldAutoResearch` | `false`; com 200, `true` |
| `RN-A5: existing research skips auto research` | já existe pesquisa (qualquer modo) | chamo `shouldAutoResearch` | `false` |
| `RN-A6: daily auto limit skips auto research` | já usei 20 de 20 hoje | chamo `shouldAutoResearch` | `false`; com 19 de 20, `true` |
| `RN-A5: normal case runs auto research` | perfil comum, descrição longa, sem pesquisa, abaixo do limite | chamo `shouldAutoResearch` | `true` |
| `RN-A7: job-only prompt uses only the job description` | `{ mode: "vaga" }` | monto o prompt | contém a descrição e "Fonte: apenas a descrição da vaga"; não contém "pesquisa na web" nem "texto colado" |
| `RN-A7: system prompt keeps "não encontrado" and the content guard` | — | leio `RESEARCH_SYSTEM_PROMPT` | contém "não encontrado" e a regra de tratar o conteúdo como dado |
| `RN-A6: auto limit reads from env` | `"5"`, ausente, `"abc"` | chamo `getMaxAutoResearchPerDay` | 5, 20, 20 |
| `RN-A1: adding a job generates research` | — | adiciono uma vaga por link ou texto | ao abrir `/vagas/[id]`, a pesquisa `vaga` está lá |
| `RN-A1: saving an ingested job generates research` | vaga da ingestão sem pesquisa | clico em "Salvar" | a pesquisa `vaga` aparece |
| `RN-A2: auto research keeps an existing web research` | pesquisa `web` salva | adiciono o link da mesma vaga de novo | a pesquisa continua `web` |
| `RN-A3: web research replaces the auto one` | pesquisa `vaga` salva | pesquiso na web | existe uma só linha, com `mode = 'web'` |
| `RN-A4: AI failure does not block adding the job` | IA falhando | adiciono uma vaga | a vaga e a candidatura estão salvas e o erro está no log |

Os testes de RN-A1 a RN-A4 dependem do banco ou do `after()` e ficam no PR separado de testes de banco (PGlite). Até lá, são conferidos à mão.

#### O que muda no código

| Parte | Mudança |
|---|---|
| Banco | Migration `ALTER TYPE research_mode ADD VALUE 'vaga'` (sozinha: o valor novo não pode ser usado na mesma transação, como na `0012`). |
| IA | `prompts.ts`: `CompanyData` ganha `{ mode: "vaga" }` e a frase de origem. Mesmo modelo (`RESEARCH_MODEL`). |
| Limites | Kind `pesquisa_auto` e `getMaxAutoResearchPerDay` em `limits.ts`. |
| Gatilhos | `after(() => autoResearchIfMissing(...))` em `addJobFromUrl`, `saveManualJob`, `openExisting` e `saveJob`. |
| `/vagas/[id]` | Action `researchFromJob(jobId)`; rótulo, dica e botão novos em `research-panel.tsx`. |
| `.env.example` | `MAX_AUTO_RESEARCH_PER_DAY=20`. |

#### Fora do escopo
- Gerar pesquisa para todas as vagas da ingestão.
- Juntar as fontes (descrição + web + colado) numa pesquisa só: cada modo continua substituindo o anterior.
- Compartilhar pesquisas entre usuários.
- Gerar a pesquisa ao mudar o status de uma vaga ainda não salva (`updateStatus`).

#### Tradeoffs aceitos
- **Uma chamada do Sonnet por vaga adicionada ou salva**, mesmo que eu nunca abra o detalhe. Em troca, a pesquisa já está pronta quando abro. O limite de 20/dia segura o custo.
- **Sem aviso na tela se a automática falhar.** O botão "Gerar a partir da vaga" aparece e resolve.
- **A pesquisa leva ~30–60 s depois da adição.** Se eu abrir a vaga na hora, ainda vejo o botão "Gerar a partir da vaga"; clicar nele enquanto a automática roda gasta 2 do limite `pesquisa_auto`. O resultado continua certo: o botão faz upsert e o insert da automática não faz nada.

### 12.7 Status "Fechada" para arquivar candidaturas

**Status:** em andamento (issue #18).

**Problema:** vagas que eu adiciono à mão nunca saem de `/vagas` (§12.2: não expiram pela janela de dias) e costumam ter nota alta, então ficam no topo para sempre, mesmo depois de a empresa encerrar a vaga. O sistema não tem como saber que ela fechou (vaga `manual` não tem API de origem e não abrimos links de terceiros, RN-M2), e não existe jeito de tirá-la dali.

**Mudança:** um novo status de candidatura, `fechada`, que funciona como arquivo. A vaga fechada some de `/vagas` e das colunas do kanban, mas continua no banco e pode ser reaberta. Vale para qualquer vaga, não só as adicionadas à mão.

`fechada` ≠ `rejeitada`: "rejeitada" é o resultado do meu processo seletivo e continua sendo coluna do kanban; "fechada" é a vaga que deixou de existir, ou que eu só quero tirar da frente.

#### Regras

| Regra | Descrição |
|---|---|
| RN-F1 | Mudar para `fechada` nunca preenche `applied_at`. Se a data já existe, ela é mantida. |
| RN-F2 | Candidatura `fechada` não aparece em `/vagas` (nem com filtros) nem em nenhuma coluna do kanban. Não existe coluna "Fechada": as fechadas ficam no bloco recolhido "Fechadas (N)" abaixo do kanban. |
| RN-F3 | No MCP, `listar_candidaturas` sem filtro não traz as fechadas; com `status: "fechada"`, traz só elas. As ferramentas de ranking (`getRankedJobs`) também não trazem. |
| RN-F4 | Reabrir volta para `salva` (não guardamos histórico de status). Também dá para reabrir mudando o status no seletor de `/vagas/[id]`. |
| RN-F5 | `/vagas/[id]` de uma vaga fechada continua abrindo e mostra o status "Fechada". |
| RN-F6 | Como marcar: seletor de status (card do kanban e `/vagas/[id]`) ou botão "Vaga fechada" (card de `/vagas` e `/vagas/[id]`). |

#### Testes de aceitação

| Teste | Dado | Quando | Então |
|---|---|---|---|
| `RN-F1: closing a saved job does not set applied_at` | sem `applied_at` | chamo `nextAppliedAt(null, "fechada")` | `null` |
| `RN-F1: closing keeps an existing applied_at` | `applied_at` preenchido | chamo `nextAppliedAt(data, "fechada")` | mantém a data |
| `RN-F2: board columns exclude fechada` | — | chamo `groupByStatus([])` | as colunas são as 5 de antes, na mesma ordem |
| `RN-F2: closed applications are not in any board column` | uma `salva` e uma `fechada` | chamo `groupByStatus` | a fechada não está em nenhuma coluna, só em `closed` |
| `RN-F3: MCP accepts status "fechada"` | — | valido `{ status: "fechada" }` | aceito |
| `RN-F3: MCP hides closed applications by default` | lista com uma fechada | chamo `filterByStatus(rows)` | sem a fechada |
| `RN-F3: MCP with status fechada returns only closed ones` | a mesma lista | chamo `filterByStatus(rows, "fechada")` | só a fechada |
| E2E `recrutador fecha uma vaga e depois reabre` | demo | fecho pelo seletor, abro `/vagas`, reabro | some do kanban e de `/vagas`; aparece em "Fechadas"; volta para "Salva" |

A exclusão em `getRankedJobs` (RN-F2) depende do banco e fica no PR de testes de banco (PGlite). Até lá, é conferida no E2E e à mão.

#### O que muda no código

| Parte | Mudança |
|---|---|
| Banco | Migration `ALTER TYPE application_status ADD VALUE 'fechada'`, sozinha (o valor novo não pode ser usado na mesma transação, como na `0012`). |
| `status.ts` | `fechada` em `STATUSES`; `BOARD_STATUSES`, `ARCHIVED_STATUS`, `STATUS_LABEL.fechada`; `nextAppliedAt` (RN-F1); `groupByStatus` devolve `{ columns, closed }`; `filterByStatus` (MCP). |
| `/vagas` | `getRankedJobs` faz `LEFT JOIN applications` do mesmo usuário e exclui `fechada` (sem duplicar linhas, por causa do UNIQUE `(user_id, job_id)`). Botão `CloseJobButton` no card. |
| `/candidaturas` | Colunas vêm de `BOARD_STATUSES`; bloco `<details>` "Fechadas (N)" com "Reabrir". |
| `/vagas/[id]` | Botão "Vaga fechada" e aviso quando o status é "Fechada". |
| MCP | `listar_candidaturas` usa `filterByStatus`; descrições atualizadas. |

#### Fora do escopo
- Detectar automaticamente que a vaga fechou.
- Histórico de status / reabrir no status anterior.
- Coluna "Fechada" no kanban ou arrastar para arquivar.

#### Tradeoffs aceitos
- **Status em vez de `applications.archived_at`.** Mais simples e cabe no fluxo atual (select, kanban, MCP), mas reabrir perde o status anterior (volta para `salva`). Se isso virar necessidade, dá para migrar para `archived_at` depois.
- **Fechar uma vaga ainda não salva cria a candidatura** (com status `fechada`), porque é a candidatura que guarda o status.
