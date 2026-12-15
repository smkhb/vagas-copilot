# Vagas Copilot

[![CI](https://github.com/smkhb/vagas-copilot/actions/workflows/ci.yml/badge.svg)](https://github.com/smkhb/vagas-copilot/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

🇧🇷 [Leia em português](README.md)

### Land your first tech job without opening a hundred postings a day.

Every day, Vagas Copilot looks for internship and junior openings, tells you which ones fit you and why, and drafts the cover letter and CV for each one. You just decide where to apply.

**[▶ Try the demo](https://vagas-copilot.vercel.app)**: click **Ver demo sem cadastro** ("see the demo, no sign-up"). No account needed.

> The app's interface and AI output are in Brazilian Portuguese: it targets the Brazilian job market (Gupy, plus Greenhouse companies hiring in Brazil).

It's **open source**. The live version shows the demo but doesn't accept new sign-ups, because the AI runs on the project's paid key. To use it with your own profile, [run your own instance](#run-your-own-instance): everything fits in the free tiers of Supabase and Vercel, and you only pay for AI usage.

![Demo mode tour: scored job list, cover letter, kanban, market and CV analysis](public/demo.gif)

## Who it's for

People looking for their first developer job. If you've been there, you know the routine: dozens of postings a day, long descriptions that end up asking for 5 years of experience, a cover letter written from scratch for each one, and a spreadsheet nobody manages to keep up to date.

## How it works

1. **Tell it who you are.** Upload your CV as a PDF and say what you're looking for: role, level, city and whether you prefer remote work. The app suggests your skills from the CV.
2. **Get scored openings.** Every day it fetches new openings and scores each one from 0 to 100 against your profile. The ones that don't fit at all (senior roles, other fields) don't even show up.
3. **Apply with everything ready.** For each opening you get a cover letter, a tailored CV and research on the company. You open the posting, check it and apply.

## What it does for you

| | |
| --- | --- |
| ![Job list with scores and a preview of the selected opening](public/screenshots/vagas.png) | ![Job detail with the cover letter ready](public/screenshots/detalhe.png) |
| **Know why an opening fits you.** Each opening comes with a score, three reasons in plain language, and the skills you have and the ones you're missing. | **Cover letter and CV ready, nothing made up.** Both are written for that opening using only what's in your CV. You edit and copy. |
| ![Kanban with applications and a summary at the top](public/screenshots/candidaturas.png) | ![Market screen with the most requested skills and what to study first](public/screenshots/mercado.png) |
| **Never lose track of your applications.** A board shows where each opening stands: saved, applied, interview, offer or rejected. | **Know what to study.** See the skills that show up most in openings in your field, which ones you already have, and the 3 most worth learning. |

And also:

- **Job research:** what the company does, its tech stack, the day-to-day of the role, and a project idea to catch the recruiter's eye.
- **A score for your CV:** an analysis with before → after rewrite tips.
- **Openings from anywhere:** found one on another site? Paste the link or the posting text, and it gets a score like the others.
- **Ask Claude:** _"which new openings above 80 came out today?"_ (see [Use it from Claude](#use-it-from-claude-mcp)).

## Why it doesn't apply for you

Vagas Copilot does everything **up to the final click**: it finds, filters, scores, drafts the text and opens the posting. **You always apply yourself.** That's on purpose, and it's also a limit set by the platforms:

- **LinkedIn** forbids automation and scraping in its terms of use (your account may get banned);
- **Greenhouse** has a public read API, but submitting an application requires the company's key;
- **Gupy** offers no application API for candidates.

That's why the automatic openings come only from public read APIs (Gupy and Greenhouse). Found an opening somewhere else? You add it yourself.

## Built in public

This is a junior developer's portfolio project, built to learn real backend work, with [Claude Code](https://claude.com/claude-code) as a pair programmer. Every feature started from a spec with numbered rules and acceptance tests approved before any code. The whole process is in the repository (in Portuguese):

- [`docs/SPEC.md`](docs/SPEC.md): the full spec, with build phases, business rules (RN) and acceptance tests for each change;
- [`docs/PROGRESS.md`](docs/PROGRESS.md): what's done, what's in progress and open questions;
- [`docs/learning-log.md`](docs/learning-log.md): concepts I studied along the way (RLS, idempotency, upsert, transactions…);
- [`docs/obs/`](docs/obs/): notes on specific decisions (OAuth login, AI costs);
- [`CLAUDE.md`](CLAUDE.md): the instructions Claude Code follows in this repository.

## Contributing

Contributions are welcome, especially from people who are also starting out. Adding a company or a skill to the dictionary makes a great first PR. Read [`CONTRIBUTING.md`](CONTRIBUTING.md) and the [code of conduct](CODE_OF_CONDUCT.md). Issues and PRs in English are welcome. Found a security issue? Follow [`SECURITY.md`](SECURITY.md) instead of opening a public issue.

## Technical details

From here on, it's for those who want to understand how the app was built or run their own instance.

- [Each screen in detail](#each-screen-in-detail)
- [Use it from Claude (MCP)](#use-it-from-claude-mcp)
- [Architecture](#architecture)
- [Technical decisions](#technical-decisions)
- [Stack](#stack)
- [Run your own instance](#run-your-own-instance)
- [Scripts](#scripts)

### Each screen in detail

| Screen | What it does |
| --- | --- |
| **Vagas** (jobs) | Openings ranked by how well they fit your profile, with 3 reasons and the skills you're missing. Filters by origin (Brazil/international), workplace type, source and minimum score. You can also **add an opening** by pasting its link (Gupy or Greenhouse) or the posting text, from any site. |
| **Detail** | **Job research**: what the company does, the problem it solves, its tech stack and the day-to-day of the role, plus **one project idea** to catch the recruiter's eye. Uses web search or text you paste. |
|  | A short **cover letter** and a "why you fit" summary, which you can edit and copy. |
|  | **CV for this opening**: the AI reorganizes your CV for the role and includes the project you built (it reads the GitHub README). It never makes things up, and a non-AI check warns you if a skill shows up that isn't in your CV. |
| **Candidaturas** (applications) | Kanban (saved → applied → interview → offer / rejected) with drag and drop and personal notes. |
| **Mercado** (market) | The most requested skills in your area over the last 30 days, which ones you have and the top 3 worth studying. |
| **Perfil** (profile) | PDF CV upload, with **skills suggested from your CV** and an AI analysis: scores for experience, technologies and results, plus before → after rewrite tips. The MCP token is generated here too. |

### Use it from Claude (MCP)

The app has an [MCP](https://modelcontextprotocol.io) server at `/api/mcp`. With it, you ask Claude in plain language, for example: _"which new openings above 80 came out today?"_. There are 3 read-only tools: `buscar_vagas` (search jobs), `listar_candidaturas` (list applications) and `lacunas_de_skills` (skill gaps).

1. In **Perfil → Acesso pelo Claude (MCP)**, generate a personal token. It's shown only once; generating a new one revokes the old one.
2. In Claude Code:

```bash
claude mcp add --transport http vagas https://vagas-copilot.vercel.app/api/mcp \
  --header "Authorization: Bearer YOUR_TOKEN"
```

On your own instance, replace the URL with your deployment's.

### Architecture

```mermaid
flowchart LR
    subgraph GH["GitHub Actions (daily, 9am BRT)"]
        cron["cron"]
    end

    subgraph Sources["Public APIs"]
        gupy["Gupy"]
        greenhouse["Greenhouse"]
        github["GitHub<br/>(project README)"]
    end

    subgraph Vercel["Next.js on Vercel"]
        ingest["/api/cron/ingest<br/>adapters + skill extraction"]
        match["/api/cron/match<br/>pre-filter + AI score"]
        demo["/api/cron/demo<br/>demo mode reset"]
        pages["Pages (server components)<br/>+ server actions"]
        mcp["/api/mcp<br/>MCP server"]
    end

    subgraph Supabase
        auth["Auth (GitHub)"]
        db[("Postgres + RLS")]
        storage["Storage (CVs)"]
    end

    claude["Claude API<br/>Haiku: scores · Sonnet: letter, CV and research<br/>+ web search (runs at Anthropic)"]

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
    user(("You")) --> pages
    assistant(("Claude / MCP client")) --> mcp
```

**The path of an opening:**

1. **Ingestion.** The adapters fetch openings and upsert them into `jobs`. Skills are extracted from the description without AI, using a dictionary with synonyms. Openings added by hand go into the same table, visible only to whoever added them.
2. **Pre-filter.** Also without AI: drops senior or mid-level roles and the ones unrelated to your target roles, your skills or your preferred workplace type.
3. **AI score.** Only what's left goes to Claude Haiku, which returns a score, reasons and missing skills. The response is validated with Zod.
4. **On demand.** Cover letter, CV analysis, job research and the tailored CV use Claude Sonnet and only run when you click.

### Technical decisions

- **Pre-filter before AI.** Most openings are dropped by simple, free rules. The AI only sees what has a chance, and each run has a cap (`MAX_SCORES_PER_RUN`).
- **Every AI output is validated with Zod.** The model answers in a JSON format defined by a Zod schema. If the answer doesn't match, the app retries once and then shows a clear error, instead of breaking the page or saving garbage. Route and server action inputs go through Zod too.
- **The right model for each task.** Haiku scores openings because it's fast, cheap and runs in batches. Sonnet writes the texts people will read and send.
- **Honesty in the CV.** The prompt forbids inventing companies, titles, dates, numbers or skills. Afterwards, a non-AI check compares the skills in the generated CV with the sources (your CV, your profile, the README and your note) and flags anything without a source.
- **Web search without scraping.** Job research uses the official web search tool of the Anthropic API, which runs on Anthropic's servers: our server never opens a page. Sources are shown as links. The project README comes from the official GitHub API.
- **Per-user cost limits.** Every AI call is logged in `ai_requests`, and the limit is a count on that table, checked before the call:

  | What | Limit | Variable |
  | --- | --- | --- |
  | Openings scored per run | 30 | `MAX_SCORES_PER_RUN` |
  | "Calcular notas agora" button | once every 10 min | — |
  | Cover letters | 20 per day | — |
  | CV analyses | 5 per day | — |
  | Openings added by hand | 20 per day | `MAX_MANUAL_ADDS_PER_DAY` |
  | Job research (web / pasted) | 3 / 10 per day | `MAX_WEB_RESEARCH_PER_DAY` / `MAX_PASTED_RESEARCH_PER_DAY` |
  | Tailored CVs | 5 per day | `MAX_TAILORED_CV_PER_DAY` |

- **Postgres RLS plus filtering in code.** Every table with personal data has Row Level Security: through Supabase, the database only returns the logged-in user's rows. The server uses Drizzle, which bypasses RLS, so server actions also filter by `user_id` and never trust ids coming from the browser. Someone else's resource returns "not found", never "forbidden".
- **Failure-tolerant adapters.** Each source has a timeout, a simple retry and at most 1 request per second. If one source goes down, the others keep going.
- **Market page cache.** Skill stats are cached (Next.js `"use cache"`) and invalidated by tag when ingestion brings new openings.
- **Safe demo mode.** The "Ver demo sem cadastro" button logs into a shared fictional account. For visitors, AI and profile editing are blocked on the server, not just hidden in the UI. The kanban stays open, and the data resets every day through the same cron. The demo's cover letters were generated once and are reused, so the reset costs nothing.
- **MCP token stored as a hash.** The database only holds the token's SHA-256. If it leaks, nobody can use the tokens.

### Stack

Next.js 16 (App Router, server actions) · TypeScript strict · Tailwind CSS + shadcn/ui · Supabase (Postgres, Auth, Storage) · Drizzle ORM · Zod · Anthropic SDK · MCP SDK · Vitest · Playwright · Vercel · GitHub Actions

### Run your own instance

New sign-ups are closed on the public instance, because all AI runs on the project's Anthropic key (see [`docs/obs/acesso-e-custos.md`](docs/obs/acesso-e-custos.md), in Portuguese). To actually use it, deploy your own. Everything fits in the free tiers of Supabase, Vercel and GitHub; the only cost is Anthropic API usage.

Requires Node 24+.

#### 1. Supabase

1. Create a project on [Supabase](https://supabase.com).
2. In **Project Settings → API**, copy the URL and the publishable key.
3. In **Connect → Transaction pooler** (port 6543), copy the Postgres connection string.

#### 2. GitHub login

The app only supports GitHub login. Create a GitHub OAuth App and enable the provider in Supabase. The step-by-step guide is in [`docs/obs/login-github-oauth.md`](docs/obs/login-github-oauth.md#2-configuração-feita-fora-do-código-uma-vez-só) (in Portuguese). In **Authentication → URL Configuration**, add `http://localhost:3000/**` and your deployment URL.

#### 3. Running locally

```bash
npm install
cp .env.example .env.local   # fill in the variables (each one has a comment, in Portuguese)
npm run db:migrate           # creates the tables, the RLS policies and the CV bucket
npm run dev                  # http://localhost:3000
```

To get openings into the database, call ingestion and then match. Both require the `CRON_SECRET` from `.env.local`:

```bash
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/ingest
curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/match
```

The Greenhouse companies live in [`src/config/companies.ts`](src/config/companies.ts). Edit the list to follow the companies you want.

#### 4. Deploy on Vercel

Import the repository on [Vercel](https://vercel.com) and add the same variables as in `.env.local`. Then add the deployment URL to the Supabase Redirect URLs.

#### 5. Daily cron (GitHub Actions)

The workflow [`.github/workflows/ingest.yml`](.github/workflows/ingest.yml) calls ingestion, match and the demo reset every day at 9am (Brasília time). In your repository, under **Settings → Secrets and variables → Actions**:

- **Secret** `CRON_SECRET`: the same value as in `.env.local`/Vercel;
- **Variable** `APP_URL`: your deployment URL, without a trailing slash (e.g. `https://my-vagas.vercel.app`).

#### 6. Demo mode (optional)

1. In Supabase, under **Authentication → Users → Add user**, create the demo user and check **Auto Confirm**.
2. Put the email and password in `DEMO_EMAIL` and `DEMO_PASSWORD` in `.env.local`.
3. With `npm run dev` running, run `npm run demo:seed`. The first time it calls the AI (scores, CV analysis and 2 cover letters), so it takes a few minutes. After that it only restores the data.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generates Next route types and runs `tsc` |
| `npm test` | Unit tests (Vitest): adapters with fixtures, pre-filter, AI response parsing, skill gaps… |
| `npm run test:e2e` | End-to-end tests (Playwright) on demo mode. Requires the demo to exist. |
| `npm run db:generate` / `npm run db:migrate` | Generates and applies Drizzle migrations |
| `npm run demo:seed` | Creates or restores the demo data |
| `npm run demo:gif` | Re-records the GIF in this README (Playwright + ffmpeg) |

## License

[MIT](LICENSE): use, modify and distribute freely, keeping the copyright notice.
