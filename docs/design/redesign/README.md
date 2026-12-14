# Redesign da interface (dark mode)

**Status:** planejado. Issue épica: #<NÚMERO> (uma etapa por PR).
**Mockups:** canvas de design no Claude, exportado para esta pasta:

- `screens/*.png`: um print por tela. **É a referência visual principal.**
- `html/*.html`: os mockups em HTML. **Só referência**: têm estilos inline e dados fixos. Nunca copie esse código para o app.

## Problema

As páginas logadas são uma coluna única de ~720 px. Em telas grandes, ⅔ da largura fica vazia, e o detalhe da vaga vira um rolo de ~2.200 px. A navegação são abas pequenas no topo, e nota, ações e textos longos têm o mesmo peso visual.

## Princípios

1. **Barra lateral fixa** com a navegação, as contagens (vagas, candidaturas) e o usuário, no lugar das abas do topo. O conteúdo usa a largura toda (máx. ~1200 px de conteúdo útil).
2. **Mais de uma coluna** sempre que a tela tiver conteúdo principal e de apoio: lista + prévia, conteúdo + coluna lateral.
3. **Hierarquia:** uma ação primária por tela (botão índigo), o resto como botões secundários ou fantasmas.
4. **Nota = cor + número**, nunca só cor (acessibilidade).
5. **Texto longo recolhido por padrão** (descrição da vaga, texto do CV).
6. **Responsivo:** em celular a barra lateral vira um topo ou um menu, e as colunas empilham.
7. **Acessível:** contraste mínimo de 4.5:1 (inclusive textos cinza pequenos), foco visível, `<button>`, `<a>`, `<label>` reais e alvos de toque ≥ 44 px.

## Regras de implementação

- **Tailwind 4 + shadcn/ui + lucide-react**, como já está no projeto. Componentes novos em `src/components/`, usando os componentes de `src/components/ui/` quando existirem (`Button`, `Card`, `Dialog`, `Input`, `Label`, `Textarea`). Para os que faltam (Tabs, Select, Badge, Sidebar), use `npx shadcn add <nome>`.
- **Cores só pelos tokens** (variáveis CSS do `globals.css`). Nada de hex solto nas classes, como `bg-[#13171C]`.
- **Ícones:** `lucide-react`. Nada de emoji na interface.
- **Lógica intocada:** o redesign mexe em layout e estilo. Queries, server actions, validação e regras de negócio não mudam. Se uma tela pedir um dado que não existe, pare e pergunte.
- **Textos que os testes E2E usam:** manter ou atualizar o teste no mesmo PR, nunca apagar. Hoje `e2e/demo.spec.ts` depende de:
  - heading "Vagas para você";
  - link "Detalhes e carta" (some no novo layout: trocar por "Ver detalhes" e atualizar o teste);
  - texto "Carta de apresentação" e textbox "Carta";
  - colunas do kanban como `region` com o nome do status ("Salva", "Oferta"…);
  - link "Candidaturas" e "Mercado" na navegação;
  - texto "3 skills para estudar".

## Tokens

Tema **escuro como padrão** (classe `dark` no `<html>`). O tema claro atual continua no `:root` e pode virar um botão de alternar depois (o `next-themes` já está instalado). Fora do escopo desta épica.

Valores em hex: converta para `oklch` no `globals.css`, como os atuais.

| Variável shadcn (`.dark`) | Uso | Valor |
|---|---|---|
| `--background` | fundo da página | `#0A0C0F` |
| `--foreground` | texto principal | `#E7EAEE` |
| `--card` / `--popover` | cards, painéis | `#13171C` |
| `--muted` | fundos discretos, chips | `#1A1F26` |
| `--muted-foreground` | texto secundário | `#A0A8B3` |
| `--border` | bordas de card | `#1F242B` |
| `--input` | bordas de campo e botão secundário | `#2A313A` |
| `--primary` | ação primária (índigo) | `#8EA2FF` |
| `--primary-foreground` | texto no botão primário | `#0A0C0F` |
| `--accent` | item ativo da navegação, hover | `#1A1F26` |
| `--ring` | foco | `#8EA2FF` |
| `--sidebar` | fundo da barra lateral | `#0E1115` |
| `--sidebar-border` | borda da barra lateral | `#1F242B` |

Tokens novos (adicione em `.dark` e `:root`, e exponha no `@theme inline` como `--color-*`):

| Variável | Uso | Valor (dark) |
|---|---|---|
| `--score-high` / `--score-high-bg` | nota ≥ 80, "tem" a skill | `#5DD6A8` / `#12261F` |
| `--score-mid` / `--score-mid-bg` | nota 60–79, "falta" a skill | `#F0B860` / `#2A2114` |
| `--score-low` / `--score-low-bg` | nota < 60 | `#A0A8B3` / `#1A1F26` |
| `--primary-soft` / `--primary-soft-foreground` | badge "Adicionada por você", botão secundário de destaque | `#1B2140` / `#C9D2FF` |

**Tipografia:** Inter para o corpo (`--font-sans`) e Space Grotesk para títulos e números grandes (`--font-heading`), as duas via `next/font/google` em `src/app/layout.tsx`, no lugar da Geist. Os números usam `tabular-nums`.

**Escala:** corpo 14 px; título de página 28 px semibold; rótulo de seção 12 px, maiúsculas, `tracking-wider`, cor `muted-foreground`; nota grande 40–48 px.

**Raio:** `--radius: 0.625rem` (mantém). Cards `rounded-xl`, chips `rounded-full`.

## Componentes novos

| Componente | Onde | Descrição |
|---|---|---|
| `AppShell` | `src/components/app-shell.tsx` | Barra lateral + área de conteúdo. Substitui o `AppNav` nas páginas logadas. Mantém o `DemoBanner`. |
| `SidebarNav` | dentro do `AppShell` | Logo, links com ícone e contagem, `aria-current="page"` no ativo, usuário no rodapé. Em < 768 px vira um topo com menu. |
| `ScoreBadge` | `src/components/score-badge.tsx` | Número da nota sobre o fundo da faixa (high/mid/low). Tamanhos `sm` (lista, kanban) e `lg` (detalhe). `aria-label="Nota X de 100"`. Função pura `scoreTone(score)` com teste Vitest. |
| `SkillChip` | `src/components/skill-chip.tsx` | Variantes `has` (verde, "✓ tem"), `missing` (âmbar, borda tracejada, "falta"), `neutral`. Pode substituir ou estender o `skill-chips.tsx` atual. |
| `SectionLabel` | `src/components/section-label.tsx` | O rótulo de seção (12 px, maiúsculas). |
| `StatCard` | `src/components/stat-card.tsx` | Rótulo + número grande (resumo do kanban). |

## Telas

| Mockup | Rota | Layout |
|---|---|---|
| `Landing` | `/` | Hero em 2 colunas (texto + prévia da lista de vagas) e 3 cards de recursos em grid. |
| `Main` (Vagas) | `/vagas` | Cabeçalho com ações ("Calcular notas", "Adicionar vaga"), barra de filtros, e **lista à esquerda + prévia da vaga selecionada à direita**. A vaga selecionada fica na URL (`/vagas?v=<id>`), para a página continuar sendo server component. Em celular, a prévia some e o card leva ao detalhe. |
| `VagaDetalhe` | `/vagas/[id]` | **Coluna principal com abas:** Pesquisa da vaga, Carta, CV para a vaga, Descrição. **Coluna lateral:** nota + motivos, status da candidatura, notas. |
| `Candidaturas` | `/candidaturas` | 4 `StatCard` (no quadro, aplicadas, com resposta, nota média), kanban em 5 colunas com rolagem horizontal, coluna vazia com área "Arraste um card para cá". |
| `Mercado` | `/mercado` | 3 cards "Estude primeiro", filtro segmentado Todas/Nacionais/Internacionais no lugar da coluna "Internacionais". Tabela com barra de % (15 linhas + "Ver todas") à esquerda; "Seu encaixe" e "Próximas lacunas" à direita. |
| `Perfil` | `/perfil` | Esquerda: preferências (2×2), skills, MCP. Direita: análise do CV (nota + 3 subnotas em grid), dicas em "antes / depois" lado a lado, texto do CV recolhido. |
| `EditarPerfil` | `/onboarding` (cria e edita o perfil; o "Editar" de `/perfil` leva para cá) | Formulário em 2 colunas (sobre você / skills + CV) e barra de ações no fim com o aviso "Ao salvar, as notas das vagas são recalculadas". |

### Dados calculados que o mockup mostra

Calcule a partir dos dados que já existem, sem query nova cara:

- **Candidaturas:** "No quadro" = total sem as fechadas; "Aplicadas" = com `applied_at`; "Com resposta" = status entrevista, oferta ou rejeitada; "Nota média" = média de `score` das candidaturas com nota.
- **Mercado, "Seu encaixe":** quantas das 20 skills mais pedidas o perfil tem. "Próximas lacunas": as que faltam, depois das 3 de "Estude primeiro".
- **Barra lateral:** contagem de vagas com nota (`countMatches`) e de candidaturas.

## Dependências de outras issues

O mockup já mostra duas funcionalidades que **ainda não existem**:

- **Status "Fechada"** (botão "Marcar como fechada", botão "Fechadas (N)" no kanban): issue #<NÚMERO>.
- **Pesquisa automática** ("Gerado a partir da descrição da vaga", botão "Gerar a partir da vaga"): issue #<NÚMERO>.

Se a issue não estiver feita quando a tela for refeita, **deixe o elemento de fora**. Não implemente a funcionalidade dentro do PR de UI.

## Ordem de trabalho

Um PR por etapa, nesta ordem (cada etapa depende da anterior):

1. **Fundação:** tokens dark no `globals.css`, `dark` padrão no `<html>`, fontes Inter e Space Grotesk, `ScoreBadge`, `SkillChip`, `SectionLabel`. Nenhuma página muda de layout; as páginas só ficam escuras.
2. **`AppShell`:** barra lateral em todas as páginas logadas, no lugar do `AppNav`.
3. `/vagas`: lista + prévia.
4. `/vagas/[id]`: abas + coluna lateral.
5. `/candidaturas`.
6. `/mercado`.
7. `/perfil` e `/onboarding` (edição).
8. `/` (landing).

## Como validar cada PR

- `npm run lint`, `npm run typecheck`, `npm test` e `npm run test:e2e`.
- Conferir no navegador em 1440 px, 1024 px e 390 px (celular).
- Navegar só com teclado: Tab chega em tudo e o foco é visível.
- Modo demo (`/` → "Ver demo") funcionando.

## Fora do escopo

- Botão de alternar tema claro/escuro.
- Arrastar e soltar novo no kanban (o atual continua).
- Mudanças em queries, actions, prompts de IA ou banco.
- Animações além das transições de hover e foco.
