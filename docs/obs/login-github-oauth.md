# Como funciona o login com GitHub (OAuth)

Commits da Fase 1: `96fd90a` (clients do Supabase e proxy de sessão) e
`ee397a2` (login com GitHub).

## 1. O que é OAuth, em uma frase

Em vez de o app guardar senha, ele pede ao **GitHub** para confirmar quem a
pessoa é. O GitHub devolve uma prova ("código"), e o **Supabase Auth** troca
essa prova por uma **sessão** do nosso app.

Quem participa:
- **Navegador** do usuário
- **Nosso app** (Next.js na Vercel)
- **Supabase Auth**: cuida de usuários e sessões (tabela `auth.users`)
- **GitHub**: confirma a identidade

## 2. Configuração feita fora do código (uma vez só)

1. **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**
   - *Homepage URL*: `https://vagas-copilot.vercel.app`
   - *Authorization callback URL*: a URL de callback **do Supabase**
     (`https://SEU-PROJETO.supabase.co/auth/v1/callback`), não a do app.
   - Gera um **Client ID** e um **Client Secret**.
2. **Supabase → Authentication → Sign In / Providers → GitHub**: ativado,
   com o Client ID e o Client Secret colados ali. O secret fica **no Supabase**,
   nunca no nosso código nem no `.env`.
3. **Supabase → Authentication → URL Configuration**:
   - *Site URL*: `https://vagas-copilot.vercel.app`
   - *Redirect URLs*: as URLs para onde o Supabase pode devolver o usuário
     (produção, `http://localhost:3000/**` e os previews da Vercel).
     **(conferir quais estão cadastradas)**

No nosso `.env` só ficam `NEXT_PUBLIC_SUPABASE_URL` e
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Os dois são públicos de propósito:
quem protege os dados é o RLS.

## 3. O fluxo, passo a passo

    Navegador          Nosso app             Supabase Auth          GitHub
       |  clica "Entrar"  |                        |                    |
       |----------------->| signInWithOAuth        |                    |
       |                  |----------------------->|                    |
       |<-------- redirect para o GitHub ----------|                    |
       |-------------------------------------------------------------->|
       |                  |                        |   usuário autoriza |
       |<-------------- redirect com ?code= para o Supabase ------------|
       |----------------------------------------->| valida com o GitHub|
       |<------ redirect para /auth/callback?code= |                    |
       |----------------->| exchangeCodeForSession |                    |
       |                  |----------------------->|                    |
       |<-- cookies de sessão + redirect /perfil   |                    |

1. **Botão "Entrar com GitHub"** (`src/components/login-button.tsx`) dispara
   uma Server Action em `src/app/auth/actions.ts`.
2. A action chama `supabase.auth.signInWithOAuth({ provider: "github",
   options: { redirectTo: ".../auth/callback" } })`. O Supabase devolve uma
   URL do GitHub, e a action faz `redirect` para ela. **(conferir parâmetros)**
3. O usuário autoriza no GitHub. O GitHub manda de volta para o Supabase, que
   confere tudo e redireciona para **o nosso** `/auth/callback?code=...`.
4. **`src/app/auth/callback/route.ts`** pega o `code` e chama
   `supabase.auth.exchangeCodeForSession(code)`. Isso cria a sessão e grava os
   **cookies** (access token + refresh token). Depois redireciona para o app
   (provavelmente `/onboarding` ou `/perfil`); se der erro, volta para
   `/?erro=login`, que é o que o `LoginButton` lê da URL. **(conferir destino)**

### PKCE (por que tem "code" e não o token direto)
O `@supabase/ssr` usa **PKCE**: antes de sair para o GitHub, o app guarda um
segredo temporário num cookie (*code verifier*). Na volta, só quem tem esse
cookie consegue trocar o `code` pela sessão. Se alguém roubar o `code` da URL,
ele não serve de nada sem o cookie.

## 4. Como o app sabe quem está logado depois

- **Clients do Supabase** (`src/lib/supabase/server.ts` e `client.ts`):
  o do servidor lê e grava os cookies de sessão; o do navegador é usado em
  componentes client.
- **`src/proxy.ts`** (o antigo "middleware") roda antes de cada requisição:
  1. chama `getClaims()`, que valida o token e **renova** se expirou,
     gravando cookies novos;
  2. manda para `/` quem tenta abrir `/onboarding`, `/perfil` ou `/vagas`
     sem estar logado.
  Também copia headers que impedem a CDN de guardar resposta com cookie de
  outra pessoa.
- **`src/lib/auth.ts` → `requireUser()`**: toda página e Server Action
  protegida chama essa função. Ela valida a sessão de novo e devolve
  `{ id, email }`, ou redireciona para `/`. O proxy sozinho **não basta**,
  porque é só uma checagem rápida.
- **`signOut`** (em `src/app/auth/actions.ts`) apaga a sessão e os cookies.

## 5. Onde o usuário fica guardado

- **`auth.users`** (gerenciada pelo Supabase): criada no primeiro login, com
  o id (uuid), o e-mail e os dados do GitHub.
- **`profiles`** (nossa): criada no onboarding, com `id = auth.users.id`.
  O RLS usa `auth.uid()` para garantir que cada um só lê e edita a própria
  linha.

## 6. Perguntas comuns de entrevista

- **Por que não guardar senha?** Menos responsabilidade de segurança: o
  GitHub cuida da autenticação e nós só recebemos a identidade confirmada.
- **Onde fica o Client Secret do GitHub?** Só no Supabase. O app nunca o vê.
- **E se o token expirar?** O proxy chama `getClaims()` a cada requisição e
  renova a sessão automaticamente com o refresh token.
- **Por que checar o login de novo em cada página/action?** O proxy pode ser
  contornado ou ter bugs. Validar perto do dado (defesa em profundidade) é a
  prática recomendada pelo próprio Next.js.

## 7. Bloquear novos cadastros

Supabase → Authentication → Sign In / Providers → desativar
"Allow new users to sign up". Quem já tem conta continua entrando.
Ver também `docs/acesso-e-custos.md`.