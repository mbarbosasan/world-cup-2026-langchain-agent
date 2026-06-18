import { AIMessage, BaseMessage, HumanMessage } from "@langchain/core/messages";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { MessagesPlaceholder } from "@langchain/core/prompts";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import "dotenv/config";
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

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
  new MessagesPlaceholder("history"),
  ["human", "{question}"],
]);

const chain = prompt.pipe(model);
const conversationHistory: BaseMessage[] = [];
const maxHistoryMessages = 8;
const glowCommands = [process.env.GLOW_BIN, "glow", "/snap/bin/glow"].filter((command): command is string => Boolean(command));

async function answerQuestion(question: string): Promise<string> {
  const response = await chain.invoke({
    question,
    history: conversationHistory.slice(-maxHistoryMessages),
  });

  conversationHistory.push(new HumanMessage(question), new AIMessage(response.text));
  return response.text;
}

function renderMarkdown(markdown: string): string {
  for (const command of glowCommands) {
    const glow = spawnSync(command, ["-"], {
      input: markdown,
      encoding: "utf8",
      stdio: ["pipe", "pipe", "ignore"],
    });

    if (glow.status === 0 && glow.stdout.trim()) {
      return glow.stdout.trimEnd();
    }
  }

  return markdown.trimEnd();
}

async function main(): Promise<void> {
  const rl = createInterface({ input, output });

  console.log("Agente Copa 2026 - Step 02: memoria curta em sessao");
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
