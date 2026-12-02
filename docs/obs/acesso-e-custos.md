# Acesso de outros usuários e custo de IA

> Status: **mitigado temporariamente**. Novos cadastros desativados no Supabase
> (Authentication → Sign In / Providers) em 2026-12-02.

## Problema

Hoje qualquer pessoa com conta no GitHub consegue entrar no app:

1. Clica em "Entrar com GitHub" → o Supabase Auth cria a conta.
2. Preenche o perfil e envia o CV no `/onboarding`.
3. No `/vagas`, clica em "Calcular notas agora".

### O que está protegido
- **Dados**: o RLS e o filtro por `user_id` em todas as consultas garantem
  que cada usuário só vê o próprio perfil, o próprio CV e as próprias notas.
- **Vagas** são públicas por design (as mesmas para todos).

### O que não está protegido: custo da IA
- Todas as notas usam a **nossa** `ANTHROPIC_API_KEY`.
- Cada clique no botão avalia até `MAX_SCORES_PER_RUN` vagas (padrão 30).
- O cron diário (`/api/cron/match`) calcula notas para **todos** os perfis.
- Custo estimado (não medido): Haiku 5.5 custa US$ 0,10 por milhão de tokens
  de entrada e US$ 0,50 por milhão de saída → cerca de 1–2 centavos de dólar
  por rodada de 30 vagas.

### Brecha de abuso
Salvar o perfil apaga as notas (`clearMatchesForUser`). Um usuário
mal-intencionado pode repetir o ciclo **salvar perfil → clicar no botão** a cada
10 minutos (o rate limit do botão), gerando cerca de 30 chamadas por conta a cada
10 minutos. Também pode criar várias contas do GitHub. O dano é limitado
(alguns dólares por dia por conta), mas não tem teto.

## Como resolver

### Já feito
- [x] Desativar novos cadastros no Supabase (só contas existentes entram).

### Recomendado agora
- [ ] **Limite de gasto mensal** no Console da Anthropic (platform.claude.com).
  Garante um teto para o pior caso, independente do código.

### Quando reabrir o cadastro
Escolher uma (ou mais) das opções:

1. **Allowlist de usuários do GitHub**: variável `ALLOWED_GITHUB_USERS`
   (lista separada por vírgula). O callback de login (`/auth/callback`)
   recusa quem não estiver na lista. Simples e suficiente enquanto o app for
   pessoal.
2. **Rate limit de salvar perfil**: não apagar as notas se o perfil foi salvo
   há menos de X minutos, ou só apagar se cargos/skills/preferência mudarem
   de fato (comparar com o perfil anterior).
3. **Cota diária por usuário**: contar notas criadas nas últimas 24 h
   (`job_matches.created_at`) e recusar acima de N (ex.: 60/dia).
4. **Cron só para usuários ativos**: pular perfis sem login nos últimos
   X dias.

### Plano do SPEC
- **Fase 6 — Modo demo**: recrutadores veem o app com dados de exemplo
  (perfil fictício + seed de vagas com notas prontas), **sem criar conta e sem
  chamar a IA**. Com isso o cadastro público pode continuar fechado.