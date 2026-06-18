# World Cup 2026 LangChain Agent

Projeto demonstrativo para construir, passo a passo, um agente com LangChain que conversa sobre as probabilidades de campeao da Copa do Mundo de 2026.

## Requisitos

- Node.js 20+
- Uma chave de API do Gemini em `GEMINI_API_KEY`

## Como rodar

```bash
cp .env.example .env
npm install
npm run dev
```

Digite `exit` para encerrar a conversa.

## Roteiro sugerido da demo

1. Comece em `step-01-system-prompt` para mostrar o agente minimo com um system prompt especializado.
2. Avance para `step-02-memory` e pergunte algo como `lembre que eu estou comparando Brasil e Franca`; depois faca uma pergunta de seguimento.
3. Avance para `step-03-guardrails` e teste uma pergunta fora de escopo ou uma pergunta pedindo aposta garantida.
4. Avance para `step-04-human-in-the-loop` e use uma hipotese como `E se a Franca tiver uma lesao importante?`.
5. Avance para `step-05-tools` e pergunte por ranking, criterios ou chance de uma selecao especifica.
6. Use `step-06-final-agent` para mostrar a versao consolidada da CLI.

## Comandos uteis

```bash
git branch
git switch step-01-system-prompt
npm run dev
npm run typecheck
```

Dentro da CLI final, digite `help` para ver exemplos de perguntas.

## Saida no terminal

A CLI renderiza Markdown com o `glow` quando ele esta instalado no ambiente. Se o comando `glow` nao estiver disponivel, a resposta e exibida em Markdown puro. O prompt tambem pede respostas mais sucintas por padrao: ate 3 bullets ou 1 paragrafo curto, salvo quando o usuario pedir mais detalhes.

Instalacao opcional do `glow`: https://github.com/charmbracelet/glow

## Branches da demonstracao

- `main`: scaffold inicial do projeto.
- `step-01-system-prompt`: agente simples com system prompt especializado na Copa de 2026.
- `step-02-memory`: adiciona memoria curta para lembrar interacoes anteriores.
- `step-03-guardrails`: adiciona guardrails para escopo, incerteza e pedidos fora da demo.
- `step-04-human-in-the-loop`: adiciona confirmacao humana para cenarios sensiveis ou especulativos.
- `step-05-tools`: adiciona tools para consultar probabilidades, ranking e criterios.
- `step-06-final-agent`: consolida a demo com CLI mais clara e documentacao final.

Cada branch foi criada de forma cumulativa a partir da anterior, permitindo comparar a evolucao com `git diff`.

## O que cada etapa demonstra

- System prompt: define papel, tom, idioma e limites basicos do agente.
- Memoria: preserva mensagens recentes para dar continuidade a uma conversa dentro da sessao.
- Guardrails: bloqueia perguntas fora do escopo e evita recomendacoes de aposta ou garantias.
- Human-in-the-loop: pede aprovacao, edicao ou cancelamento para perguntas especulativas.
- Tools: consulta dados estruturados de probabilidades, ranking e criterios antes de responder.

Na branch final, o guardrail usa uma classificacao estruturada com LangChain em vez de depender apenas de palavras-chave. Isso reduz falsos bloqueios em perguntas validas como `Qual sera a selecao campea do mundo?`.

## Aviso sobre probabilidades

As probabilidades usadas na demo sao ilustrativas e estaticas. Elas servem para demonstrar instrumentacao de agentes, memoria e tools, nao para prever resultados reais.
