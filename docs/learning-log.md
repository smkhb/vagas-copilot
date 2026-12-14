# Learning log

## To study
- **Defesa em profundidade (RLS + filtro no código)**: o Drizzle conecta como dono do banco e ignora o RLS. A policy protege quem usa o Supabase direto; o `visibleJobsCondition` protege o app. Um não substitui o outro. (§12.2)
- **Transações no banco**: `db.transaction` grava a vaga e a candidatura juntas; se uma falha, o banco desfaz as duas. Base de qualquer operação "tudo ou nada". (§12.2)
- **Valor novo de enum no Postgres**: `ALTER TYPE ... ADD VALUE` não pode ser usado na mesma transação em que foi criado. O migrator do Drizzle roda todas as migrations numa transação só, por isso a policy compara `source::text`. (§12.2)
- **XSS por URL**: um link salvo vira `<a href>`. Sem validar o protocolo, `javascript:...` executa código no navegador. Por isso `z.url({ protocol: /^https?$/ })`. (§12.2)
- **Idempotência**: adicionar o mesmo link duas vezes não cria duas vagas (UNIQUE em `source, external_id` + busca antes de inserir). (§12.2)
- **Server tools da API (web search)**: a ferramenta roda nos servidores da Anthropic, não no nosso. Por isso não é scraping nosso, mas cada busca é cobrada e as fontes precisam aparecer na tela. Respostas longas podem voltar com `stop_reason: "pause_turn"` e precisam ser continuadas. (§12.3)
- **Upsert (`INSERT ... ON CONFLICT DO UPDATE`)**: com um UNIQUE no banco, "criar ou substituir" vira um comando só e atômico. Dois cliques ao mesmo tempo não duplicam a pesquisa. (§12.3)
- **Checar antes de gastar**: limite diário conferido antes da chamada paga e chamada registrada antes da IA (mesmo se falhar, custou). Ainda existe uma pequena janela de corrida entre contar e registrar; para um limite de custo pessoal, isso é aceitável. (§12.3)
- **Código de servidor no navegador**: um componente `"use client"` que importa um arquivo leva junto tudo o que esse arquivo importa. Por isso as constantes de tamanho do CV ficam em `cv/limits.ts`, e não em `tailor.ts`, que importa o SDK da Anthropic. (§12.4)
- **Injeção de dependência simples**: `fetchReadme(repo, getJson)` recebe a função de rede como parâmetro, e o teste passa uma resposta pronta. Assim dá para testar o decode e os erros 404/403 sem internet nem mock global. (§12.4)
- **Backoff exponencial com full jitter**: a cada falha o teto da espera dobra (1 s, 2 s, 4 s…) e a espera é sorteada entre 0 e o teto. Dobrar dá tempo para a API se recuperar; sortear evita que vários clientes repitam no mesmo instante. (§12.5)
- **Quais erros repetir**: 429, 408 e 5xx temporários podem dar certo na próxima tentativa; 400/401/403/404 não mudam. Repetir só é seguro porque é GET (idempotente): um POST repetido poderia gravar duas vezes. (§12.5)
- **Header `Retry-After`**: o servidor diz quanto esperar, em segundos ou como data HTTP. Se pedir mais do que podemos esperar, é melhor falhar na hora do que estourar o tempo da função. (§12.5)
- **`after()` do Next**: agenda um trabalho para depois que a resposta já foi enviada. O usuário não espera, mas ninguém vê o erro: por isso a função nunca lança e só registra no log. Ela vive só até o limite de tempo da função na Vercel. (§12.6)
- **`ON CONFLICT DO NOTHING` x `DO UPDATE`**: os dois usam o UNIQUE para serem atômicos; um ignora o insert se já existe linha (a automática não apaga uma pesquisa melhor), o outro substitui (o clique do usuário sempre vence). (§12.6)
- **LEFT JOIN + `IS NULL OR <>`**: em `/vagas`, a maioria das vagas não tem candidatura, e o LEFT JOIN devolve `status = NULL` para elas. Em SQL, `NULL <> 'fechada'` não é verdadeiro (é NULL, lógica de três valores), então só o `ne(...)` sumiria com todas essas vagas. Por isso `status IS NULL OR status <> 'fechada'`. (§12.7)
- **Design tokens com variáveis CSS (Tailwind 4 `@theme inline`)**: a cor mora numa variável (`--score-high`) que muda entre `:root` e `.dark`. O `@theme inline` cria a classe (`text-score-high`) apontando para ela. Para trocar o tema, a página não muda: só a variável. (redesign, etapa 1)
- **`oklch`**: espaço de cor em que L é a luminosidade percebida. Facilita montar pares com contraste previsível (texto x fundo ≥ 4.5:1, WCAG AA). (redesign, etapa 1)
- **`sr-only` e `aria-label`**: texto que só o leitor de tela lê. A nota fica "cor + número" na tela e vira "Nota 92 de 100" para quem não vê; o chip verde ganha "(tem)" além do check. (redesign, etapa 1)
- **Classes completas no Tailwind**: o Tailwind lê o código procurando classes escritas por inteiro. `` `bg-score-${tone}` `` não gera nada; por isso o `ScoreBadge` usa um mapa com as classes completas. (redesign, etapa 1)
- **`cache()` do React**: guarda o resultado de uma função durante uma requisição. A barra lateral e o menu do celular pedem as mesmas contagens, mas o banco é consultado uma vez só. Não é cache entre requisições: na próxima página, busca de novo. (redesign, etapa 2)
- **`<details>`/`<summary>`**: menu que abre e fecha só com HTML, sem JavaScript nem estado, e já funciona com teclado e leitor de tela. Bom para menus simples; um menu que precisa fechar sozinho ao clicar fora pede JavaScript. (redesign, etapa 2)
- **Estado na URL (`?v=<id>`)**: a vaga escolhida mora na URL, e não num `useState`. A página continua server component, o link pode ser compartilhado e o "voltar" do navegador funciona. O preço é uma ida ao servidor a cada clique. (redesign, etapa 3)
- **Link esticado (stretched link)**: um `<a>` com `after:absolute after:inset-0` cobre o card todo, sem colocar o card inteiro dentro de um link (o que quebraria o botão de salvar). O botão fica por cima com `relative z-10`. (redesign, etapa 3)
- **Server component como prop de client component**: `JobWorkspace` é `"use client"` (guarda o status), mas recebe a pesquisa, a descrição e o card da nota já renderizados no servidor, como props `ReactNode`. O client decide só onde eles ficam; o código deles não vai para o navegador. (redesign, etapa 4)
- **Levantar o estado (lifting state up)**: a carta e o CV (nas abas) e o status (na lateral) precisam do mesmo `status`. Ele sobe para o pai comum, que passa o valor e callbacks (`onApplicationCreated`) para os filhos. (redesign, etapa 4)
- **Especificidade de CSS no Tailwind**: uma classe com variante de grupo (`group-data-horizontal/tabs:h-8`) ganha de uma simples (`h-auto`). O `!` no fim (`h-auto!`) vira `!important` e resolve sem editar o componente do shadcn. (redesign, etapa 4)
- **Estado derivado**: os 4 números do resumo não são um `useState` próprio; são calculados a cada render a partir de `items` (`applicationStats(items)`). Uma fonte da verdade só: ao mover um card, colunas e números nunca ficam fora de sincronia. (redesign, etapa 5)
- **`position: absolute` e o bloco de contenção**: um elemento absoluto se posiciona em relação ao ancestral posicionado (`relative`) mais próximo; sem nenhum, em relação à página. Os textos `sr-only` das colunas fora da tela alargavam a página no celular até o contêiner que rola ganhar `relative`. (redesign, etapa 5)

## Lacunas observadas
(preenchido nas perguntas de fim de sessão)
- 2026-12-07: perguntas de início de sessão (defesa em profundidade, idempotência da §12.2) ficaram sem resposta. Repetir no fim da sessão.
- 2026-12-07 (§12.4): as mesmas duas perguntas ficaram sem resposta de novo. Fazer no fim desta sessão.
- 2026-12-14 (início, §12.5): defesa em profundidade: acertou (Drizzle conecta como dono e ignora o RLS). Idempotência da §12.2: errou, respondeu `content_hash`, mas quem evita a vaga duplicada é o UNIQUE `(source, external_id)` + busca antes de inserir; o `content_hash` só evita regravar uma vaga que não mudou na ingestão. Repetir na próxima sessão.
- 2026-12-14 (início, redesign etapa 2): as perguntas de idempotência da §12.2 e de `LEFT JOIN` + `NULL` da §12.7 ficaram sem resposta. Repetir no fim da sessão.
- 2026-12-14 (início, redesign etapa 4): as perguntas de idempotência da §12.2 e de `LEFT JOIN` + `NULL` da §12.7 ficaram sem resposta de novo. Repetir no fim da sessão.
- 2026-12-14 (início, redesign etapa 5): as perguntas de idempotência da §12.2 e de `LEFT JOIN` + `NULL` da §12.7 ficaram sem resposta pela quarta vez. Repetir no fim da sessão.
- 2026-12-14 (início, redesign etapa 6): as mesmas duas perguntas (idempotência da §12.2, `LEFT JOIN` + `NULL` da §12.7) ficaram sem resposta pela quinta vez. Repetir no fim da sessão.
