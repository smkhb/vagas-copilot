# Learning log

## To study
- **Defesa em profundidade (RLS + filtro no código)**: o Drizzle conecta como dono do banco e ignora o RLS. A policy protege quem usa o Supabase direto; o `visibleJobsCondition` protege o app. Um não substitui o outro. (§12.2)
- **Transações no banco**: `db.transaction` grava a vaga e a candidatura juntas; se uma falha, o banco desfaz as duas. Base de qualquer operação "tudo ou nada". (§12.2)
- **Valor novo de enum no Postgres**: `ALTER TYPE ... ADD VALUE` não pode ser usado na mesma transação em que foi criado. O migrator do Drizzle roda todas as migrations numa transação só, por isso a policy compara `source::text`. (§12.2)
- **XSS por URL**: um link salvo vira `<a href>`. Sem validar o protocolo, `javascript:...` executa código no navegador. Por isso `z.url({ protocol: /^https?$/ })`. (§12.2)
- **Idempotência**: adicionar o mesmo link duas vezes não cria duas vagas (UNIQUE em `source, external_id` + busca antes de inserir). (§12.2)

## Lacunas observadas
(preenchido nas perguntas de fim de sessão)
