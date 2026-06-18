import { AIMessage, BaseMessage, HumanMessage } from "@langchain/core/messages";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import "dotenv/config";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { createGuardrailValidator, needsHumanReview } from "./guardrails.js";
import { systemPrompt } from "./prompts.js";
import { renderMarkdown } from "./terminal.js";
import { worldCupTools } from "./tools.js";

const modelName = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
const apiKey = process.env.GEMINI_API_KEY;

const model = new ChatGoogleGenerativeAI({
  model: modelName,
  temperature: 0.4,
  apiKey,
});

const guardrailModel = new ChatGoogleGenerativeAI({
  model: modelName,
  temperature: 0,
  apiKey,
});

const agent = createReactAgent({
  llm: model,
  tools: worldCupTools,
  prompt: systemPrompt,
});

const conversationHistory: BaseMessage[] = [];
const maxHistoryMessages = 8;
const validateQuestion = createGuardrailValidator(guardrailModel, () => conversationHistory.slice(-4));

async function reviewQuestionWithHuman(question: string, rl: ReturnType<typeof createInterface>): Promise<string | null> {
  if (!needsHumanReview(question)) {
    return question;
  }

  console.log("\nRevisao humana necessaria: a pergunta envolve simulacao ou hipotese sensivel.");
  console.log(`Pergunta atual: ${question}`);
  const decision = await rl.question("Aprovar, editar ou cancelar? [a/e/c]: ");
  const normalizedDecision = decision.trim().toLowerCase();

  if (normalizedDecision === "c") {
    return null;
  }

  if (normalizedDecision === "e") {
    const editedQuestion = await rl.question("Digite a pergunta revisada: ");
    return editedQuestion.trim() || null;
  }

  return question;
}

async function answerQuestion(question: string): Promise<string> {
  const guardrailMessage = await validateQuestion(question);

  if (guardrailMessage) {
    conversationHistory.push(new HumanMessage(question), new AIMessage(guardrailMessage));
    return guardrailMessage;
  }

  const result = await agent.invoke({
    messages: [...conversationHistory.slice(-maxHistoryMessages), new HumanMessage(question)],
  });
  const lastMessage = result.messages.at(-1);
  const answer = lastMessage?.text ?? "Nao consegui gerar uma resposta para essa pergunta.";

  conversationHistory.push(new HumanMessage(question), new AIMessage(answer));
  return answer;
}

async function main(): Promise<void> {
  const rl = createInterface({ input, output });

  console.log("Agente Copa 2026 - Step 06: demo final");
  console.log("Pergunte sobre favoritos, probabilidades, criterios ou cenarios da Copa do Mundo 2026.");
  console.log("Comandos: 'help' mostra exemplos, 'exit' encerra.\n");

  while (true) {
    const question = await rl.question("Voce: ");
    const command = question.trim().toLowerCase();

    if (command === "exit") {
      rl.close();
      return;
    }

    if (command === "help") {
      console.log("\nExemplos:");
      console.log("- Quais sao os 5 maiores favoritos da Copa de 2026?");
      console.log("- Qual a chance do Brasil ser campeao?");
      console.log("- Explique os criterios dessas probabilidades.");
      console.log("- E se a Franca tiver uma lesao importante antes do torneio?\n");
      continue;
    }

    if (!question.trim()) {
      continue;
    }

    const reviewedQuestion = await reviewQuestionWithHuman(question, rl);

    if (!reviewedQuestion) {
      console.log("\nAgente: Pergunta cancelada pela revisao humana.\n");
      continue;
    }

    const answer = await answerQuestion(reviewedQuestion);
    console.log(`\nAgente:\n${renderMarkdown(answer)}\n`);
  }
}

main().catch((error: unknown) => {
  console.error("Erro ao executar o agente:", error);
  process.exitCode = 1;
});
