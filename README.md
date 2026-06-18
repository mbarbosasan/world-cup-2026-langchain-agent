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

## Branches da demonstracao

- `main`: scaffold inicial do projeto.
- `step-01-system-prompt`: agente simples com system prompt especializado na Copa de 2026.
- `step-02-memory`: adiciona memoria curta para lembrar interacoes anteriores.
- `step-03-guardrails`: adiciona guardrails para escopo, incerteza e pedidos fora da demo.
- `step-04-human-in-the-loop`: adiciona confirmacao humana para cenarios sensiveis ou especulativos.
- `step-05-tools`: adiciona tools para consultar probabilidades, ranking e criterios.
- `step-06-final-agent`: consolida a demo com CLI mais clara e documentacao final.

## Aviso sobre probabilidades

As probabilidades usadas na demo sao ilustrativas e estaticas. Elas servem para demonstrar instrumentacao de agentes, memoria e tools, nao para prever resultados reais.

## Saida no terminal

As branches com agente renderizam respostas em Markdown usando o `glow` quando ele esta instalado no ambiente. Se o comando `glow` nao estiver disponivel, a resposta e exibida em Markdown puro. Os prompts tambem pedem respostas mais sucintas por padrao, salvo quando o usuario pedir mais detalhes.

Instalacao opcional do `glow`: https://github.com/charmbracelet/glow
