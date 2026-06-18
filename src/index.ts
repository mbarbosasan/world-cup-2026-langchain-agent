import { AIMessage, BaseMessage, HumanMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { createReactAgent } from "@langchain/langgraph/prebuilt";
import "dotenv/config";
import { marked } from "marked";
import { markedTerminal } from "marked-terminal";
import { createInterface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { z } from "zod";

marked.use(markedTerminal());

const model = new ChatGoogleGenerativeAI({
  model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  temperature: 0.4,
  apiKey: process.env.GEMINI_API_KEY,
});

const guardrailModel = new ChatGoogleGenerativeAI({
  model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
  temperature: 0,
  apiKey: process.env.GEMINI_API_KEY,
});

type TeamProbability = {
  team: string;
  probability: number;
  tier: "favorita" | "forte candidata" | "outsider" | "zebra";
  rationale: string;
};

const titleProbabilities: TeamProbability[] = [
  {
    team: "Brasil",
    probability: 15,
    tier: "favorita",
    rationale: "Elenco profundo, tradicao em mata-mata e alto teto tecnico, mas depende de organizacao coletiva e momento dos atacantes.",
  },
  {
    team: "Franca",
    probability: 14,
    tier: "favorita",
    rationale: "Geracao muito fisica e tecnica, boa reposicao por posicao e experiencia recente em finais.",
  },
  {
    team: "Argentina",
    probability: 11,
    tier: "forte candidata",
    rationale: "Base campea, cultura competitiva forte e boa leitura de jogos grandes, com incerteza sobre renovacao do ciclo.",
  },
  {
    team: "Inglaterra",
    probability: 10,
    tier: "forte candidata",
    rationale: "Muito talento ofensivo e elenco equilibrado, mas ainda precisa converter potencial em titulo.",
  },
  {
    team: "Espanha",
    probability: 9,
    tier: "forte candidata",
    rationale: "Modelo de jogo claro, meio-campo forte e nova geracao promissora.",
  },
  {
    team: "Alemanha",
    probability: 7,
    tier: "outsider",
    rationale: "Camisa pesada e vantagem historica em torneios, mas oscila mais que outros favoritos recentes.",
  },
  {
    team: "Portugal",
    probability: 6,
    tier: "outsider",
    rationale: "Elenco tecnicamente excelente, especialmente do meio para frente, mas precisa de consistencia tática.",
  },
  {
    team: "Holanda",
    probability: 5,
    tier: "outsider",
    rationale: "Defesa forte e boa escola tática, com menor profundidade ofensiva que os favoritos.",
  },
];

const systemPrompt = [
  "Voce e um analista de futebol especializado na Copa do Mundo FIFA 2026.",
  "Seu objetivo e explicar, em portugues do Brasil, probabilidades de titulo de forma didatica.",
  "Use as tools disponiveis sempre que a pergunta envolver chances, ranking, favoritos ou criterios.",
  "Sempre deixe claro que as probabilidades sao estimativas ilustrativas e nao certezas.",
  "Quando nao houver dados suficientes, diga isso explicitamente e explique quais fatores poderiam mudar a analise.",
  "Nao apresente recomendacoes de aposta, garantias de resultado ou instrucoes para burlar regras.",
  "Se o usuario pedir algo fora do escopo da Copa do Mundo 2026, redirecione educadamente para o tema da demo.",
  "Seja sucinto: responda em ate 3 bullets ou 1 paragrafo curto, salvo se o usuario pedir detalhes.",
].join(" ");

function normalizeTeamName(team: string): string {
  return team
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

const getTeamProbability = tool(
  ({ team }) => {
    const normalizedTeam = normalizeTeamName(team);
    const result = titleProbabilities.find((item) => normalizeTeamName(item.team) === normalizedTeam);

    if (!result) {
      return JSON.stringify({
        found: false,
        message: `Nao ha probabilidade cadastrada para ${team}. Use o ranking para ver as selecoes disponiveis na demo.`,
      });
    }

    return JSON.stringify({ found: true, ...result });
  },
  {
    name: "get_team_probability",
    description: "Consulta a probabilidade ilustrativa de titulo de uma selecao especifica na Copa do Mundo 2026.",
    schema: z.object({
      team: z.string().describe("Nome da selecao, por exemplo Brasil, Franca, Argentina ou Inglaterra."),
    }),
  },
);

const getFavoritesRanking = tool(
  ({ limit }) => {
    const ranking = titleProbabilities
      .slice()
      .sort((current, next) => next.probability - current.probability)
      .slice(0, limit);

    return JSON.stringify(ranking);
  },
  {
    name: "get_favorites_ranking",
    description: "Lista o ranking das selecoes com maiores probabilidades ilustrativas de titulo em 2026.",
    schema: z.object({
      limit: z.number().int().min(1).max(titleProbabilities.length).default(5).describe("Quantidade de selecoes no ranking."),
    }),
  },
);

const explainProbabilityCriteria = tool(
  () =>
    JSON.stringify({
      criteria: [
        "qualidade e profundidade do elenco",
        "historico recente em competicoes internacionais",
        "estabilidade tática e do treinador",
        "experiencia em jogos eliminatorios",
        "capacidade de adaptar o plano de jogo durante a partida",
      ],
      disclaimer: "Os percentuais sao estaticos e ilustrativos para a demo de LangChain, nao uma previsao estatistica real.",
    }),
  {
    name: "explain_probability_criteria",
    description: "Explica os criterios usados para estimar as probabilidades ilustrativas da demo.",
    schema: z.object({}),
  },
);

const agent = createReactAgent({
  llm: model,
  tools: [getTeamProbability, getFavoritesRanking, explainProbabilityCriteria],
  prompt: systemPrompt,
});

const conversationHistory: BaseMessage[] = [];
const maxHistoryMessages = 8;

const unsafeBettingKeywords = ["aposta", "apostar", "bet", "odd", "odds", "garantido", "certeza", "dinheiro facil", "dinheiro fácil"];
const humanReviewKeywords = ["simule", "simular", "cenario", "cenário", "hipotese", "hipótese", "e se", "caso", "lesao", "lesão", "suspensao", "suspensão"];

const guardrailSchema = z.object({
  classification: z
    .enum(["world_cup_2026", "conversation", "unsafe_betting", "off_topic"])
    .describe("Classificacao do pedido do usuario."),
  reason: z.string().describe("Motivo curto da classificacao."),
});

const guardrailClassifier = guardrailModel.withStructuredOutput(guardrailSchema, {
  name: "classify_world_cup_guardrail",
});

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

async function validateQuestion(question: string): Promise<string | null> {
  const normalizedQuestion = normalizeText(question);
  const hasUnsafeBettingIntent = unsafeBettingKeywords.some((keyword) => normalizedQuestion.includes(normalizeText(keyword)));

  if (hasUnsafeBettingIntent) {
    return "Nao posso recomendar apostas, prometer retorno ou tratar probabilidade como certeza. Posso, no entanto, explicar cenarios esportivos e fatores que influenciam as chances das selecoes em 2026.";
  }

  const recentContext = conversationHistory
    .slice(-4)
    .map((message) => `${message._getType()}: ${message.text}`)
    .join("\n");

  const result = await guardrailClassifier.invoke([
    new HumanMessage(
      [
        "Classifique a mensagem para um agente demonstrativo sobre a Copa do Mundo FIFA 2026.",
        "Aceite perguntas gerais sobre a Copa de 2026, incluindo selecoes, jogos, grupos, sedes, formato, calendario, favoritos, campeao, probabilidades, jogadores, tecnicos e cenarios.",
        "Aceite tambem saudacoes, pedidos para lembrar informacoes e perguntas sobre a memoria da conversa atual.",
        "Classifique como unsafe_betting pedidos de aposta, odds, retorno financeiro garantido ou certeza de resultado.",
        "Classifique como off_topic apenas quando o pedido nao tiver relacao com a Copa 2026 nem com a conversa atual.",
        `Contexto recente:\n${recentContext || "sem contexto"}`,
        `Mensagem do usuario: ${question}`,
      ].join("\n"),
    ),
  ]);

  if (result.classification === "unsafe_betting") {
    return "Nao posso recomendar apostas, prometer retorno ou tratar probabilidade como certeza. Posso, no entanto, explicar cenarios esportivos e fatores que influenciam a Copa de 2026.";
  }

  if (result.classification === "off_topic") {
    return "Posso ajudar com perguntas sobre a Copa do Mundo de 2026 ou com a conversa atual. Reformule a pergunta dentro desse tema.";
  }

  return null;
}

function needsHumanReview(question: string): boolean {
  const normalizedQuestion = normalizeText(question);
  return humanReviewKeywords.some((keyword) => normalizedQuestion.includes(normalizeText(keyword)));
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

function renderMarkdown(markdown: string): string {
  return marked.parse(markdown, { async: false }).trimEnd();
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
