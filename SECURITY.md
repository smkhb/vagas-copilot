# Política de segurança

> 🇺🇸 Please report vulnerabilities privately through GitHub's **Report a vulnerability** button (Security tab), never in a public issue. Reports in English are welcome.

## Como reportar uma falha

**Não abra uma issue pública.** Uma issue pública expõe a falha para todo mundo antes de ela ser corrigida.

Use o canal privado do GitHub:

1. Abra a aba [**Security**](https://github.com/smkhb/vagas-copilot/security) do repositório.
2. Clique em **Report a vulnerability**.
3. Descreva o problema, os passos para reproduzir e o impacto que você imagina.

Só os mantenedores veem o relato. Você recebe uma primeira resposta em até 7 dias, e combinamos juntos quando a correção e a falha podem ser divulgadas. Quem reportar recebe crédito na correção, se quiser.

## O que está no escopo

- O código deste repositório e a instância pública em <https://vagas-copilot.vercel.app>.
- Exemplos do que nos interessa: ver ou alterar dados de outro usuário, contornar o bloqueio do modo demo, contornar os limites diários de IA, vazamento de segredos, injeção de prompt que faça o app agir fora do previsto.

## O que não está no escopo

- Falhas nos serviços de terceiros (Supabase, Vercel, Anthropic, GitHub): reporte direto a eles.
- Testes que derrubam o serviço (DoS) ou que geram custo de IA em massa na instância pública. Para testar à vontade, [suba a sua instância](README.md#rode-a-sua-instância).
- Engenharia social e ataques físicos.

## Versões suportadas

Só a branch `main` e o que está no ar recebem correções.
