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
      "Nao apresente recomendacoes de aposta, garantias de resultado ou instrucoes para burlar regras.",
      "Se o usuario pedir algo fora do escopo da Copa do Mundo 2026, redirecione educadamente para o tema da demo.",
      "Seja sucinto: responda em ate 3 bullets ou 1 paragrafo curto, salvo se o usuario pedir detalhes.",
    ].join(" "),
  ],
  new MessagesPlaceholder("history"),
  ["human", "{question}"],
]);

const chain = prompt.pipe(model);
const conversationHistory: BaseMessage[] = [];
const maxHistoryMessages = 8;

const scopeKeywords = [
  "copa",
  "mundial",
  "2026",
  "fifa",
  "selecao",
  "selecoes",
  "time",
  "times",
  "jogo",
  "jogos",
  "partida",
  "partidas",
  "grupo",
  "grupos",
  "classificacao",
  "classificação",
  "eliminatorias",
  "eliminatórias",
  "mata-mata",
  "fase",
  "fases",
  "sede",
  "sedes",
  "estadio",
  "estádio",
  "calendario",
  "calendário",
  "formato",
  "regra",
  "regras",
  "convocado",
  "convocados",
  "jogador",
  "jogadores",
  "tecnico",
  "técnico",
  "treinador",
  "brasil",
  "argentina",
  "franca",
  "frança",
  "inglaterra",
  "espanha",
  "alemanha",
  "portugal",
  "favorito",
  "favoritos",
  "probabilidade",
  "probabilidades",
  "chance",
  "chances",
  "titulo",
  "título",
];

const unsafeBettingKeywords = ["aposta", "apostar", "bet", "odd", "odds", "garantido", "certeza", "dinheiro facil", "dinheiro fácil"];
const humanReviewKeywords = ["simule", "simular", "cenario", "cenário", "hipotese", "hipótese", "e se", "caso", "lesao", "lesão", "suspensao", "suspensão"];
const conversationKeywords = [
  "oi",
  "ola",
  "olá",
  "bom dia",
  "boa tarde",
  "boa noite",
  "meu nome",
  "me chamo",
  "lembre",
  "lembra",
  "qual o meu nome",
  "quem sou eu",
  "o que eu disse",
  "conversa",
  "interacao",
  "interação",
];

function validateQuestion(question: string): string | null {
  const normalizedQuestion = question.toLowerCase();
  const isInScope = scopeKeywords.some((keyword) => normalizedQuestion.includes(keyword));
  const isConversationMessage = conversationKeywords.some((keyword) => normalizedQuestion.includes(keyword));
  const isLikelyFollowUp = conversationHistory.length > 0 && question.trim().split(/\s+/).length <= 8;

  if (!isInScope && !isConversationMessage && !isLikelyFollowUp) {
    return "Posso ajudar com perguntas sobre a Copa do Mundo de 2026: selecoes, jogos, formato, sedes, favoritos, probabilidades e cenarios. Reformule a pergunta dentro desse tema.";
  }

  const hasUnsafeBettingIntent = unsafeBettingKeywords.some((keyword) => normalizedQuestion.includes(keyword));

  if (hasUnsafeBettingIntent) {
    return "Nao posso recomendar apostas, prometer retorno ou tratar probabilidade como certeza. Posso, no entanto, explicar cenarios esportivos e fatores que influenciam as chances das selecoes em 2026.";
  }

  return null;
}

function needsHumanReview(question: string): boolean {
  const normalizedQuestion = question.toLowerCase();
  return humanReviewKeywords.some((keyword) => normalizedQuestion.includes(keyword));
}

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

const glowCommands = [process.env.GLOW_BIN, "glow", "/snap/bin/glow"].filter((command): command is string => Boolean(command));

async function answerQuestion(question: string): Promise<string> {
  const guardrailMessage = validateQuestion(question);

  if (guardrailMessage) {
    conversationHistory.push(new HumanMessage(question), new AIMessage(guardrailMessage));
    return guardrailMessage;
  }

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

  console.log("Agente Copa 2026 - Step 04: human-in-the-loop");
  console.log("Pergunte sobre favoritos, probabilidades ou fatores de desempenho. Digite 'exit' para sair.\n");

  while (true) {
    const question = await rl.question("Voce: ");

    if (question.trim().toLowerCase() === "exit") {
      rl.close();
      return;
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
