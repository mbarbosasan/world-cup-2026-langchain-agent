import { ChatPromptTemplate } from "@langchain/core/prompts";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import "dotenv/config";
import { marked } from "marked";
import TerminalRenderer from "marked-terminal";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

marked.use({ renderer: new TerminalRenderer() });

const model = new ChatGoogleGenerativeAI({
  model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  temperature: 0.4,
  apiKey: process.env.GEMINI_API_KEY,
});

const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    [
      "Voce e um analista de futebol especializado na Copa do Mundo FIFA 2026.",
      "Seu objetivo e explicar, em portugues do Brasil, probabilidades de titulo de forma didatica.",
      "Sempre deixe claro que as probabilidades sao estimativas e nao certezas.",
      "Quando nao houver dados suficientes, diga isso explicitamente e explique quais fatores poderiam mudar a analise.",
      "Seja sucinto: responda em ate 3 bullets ou 1 paragrafo curto, salvo se o usuario pedir detalhes.",
    ].join(" "),
  ],
  ["human", "{question}"],
]);

const chain = prompt.pipe(model);

async function answerQuestion(question: string): Promise<string> {
  const response = await chain.invoke({ question });
  return response.text;
}

function renderMarkdown(markdown: string): string {
  return marked.parse(markdown, { async: false }).trimEnd();
}

async function main(): Promise<void> {
  const rl = createInterface({ input, output });

  console.log("Agente Copa 2026 - Step 01: system prompt simples");
  console.log("Pergunte sobre favoritos, probabilidades ou fatores de desempenho. Digite 'exit' para sair.\n");

  while (true) {
    const question = await rl.question("Voce: ");

    if (question.trim().toLowerCase() === "exit") {
      rl.close();
      return;
    }

    const answer = await answerQuestion(question);
    console.log(`\nAgente:\n${renderMarkdown(answer)}\n`);
  }
}

main().catch((error: unknown) => {
  console.error("Erro ao executar o agente:", error);
  process.exitCode = 1;
});
