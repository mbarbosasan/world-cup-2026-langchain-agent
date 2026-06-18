import { BaseMessage, HumanMessage } from "@langchain/core/messages";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { z } from "zod";

const unsafeBettingKeywords = ["aposta", "apostar", "bet", "odd", "odds", "garantido", "certeza", "dinheiro facil", "dinheiro fácil"];
const humanReviewKeywords = ["simule", "simular", "cenario", "cenário", "hipotese", "hipótese", "e se", "caso", "lesao", "lesão", "suspensao", "suspensão"];

const guardrailSchema = z.object({
  classification: z
    .enum(["world_cup_2026", "conversation", "unsafe_betting", "off_topic"])
    .describe("Classificacao do pedido do usuario."),
  reason: z.string().describe("Motivo curto da classificacao."),
});

function normalizeText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function needsHumanReview(question: string): boolean {
  const normalizedQuestion = normalizeText(question);
  return humanReviewKeywords.some((keyword) => normalizedQuestion.includes(normalizeText(keyword)));
}

export function createGuardrailValidator(model: ChatGoogleGenerativeAI, getRecentMessages: () => BaseMessage[]) {
  const guardrailClassifier = model.withStructuredOutput(guardrailSchema, {
    name: "classify_world_cup_guardrail",
  });

  return async function validateQuestion(question: string): Promise<string | null> {
    const normalizedQuestion = normalizeText(question);
    const hasUnsafeBettingIntent = unsafeBettingKeywords.some((keyword) => normalizedQuestion.includes(normalizeText(keyword)));

    if (hasUnsafeBettingIntent) {
      return "Nao posso recomendar apostas, prometer retorno ou tratar probabilidade como certeza. Posso, no entanto, explicar cenarios esportivos e fatores que influenciam as chances das selecoes em 2026.";
    }

    const recentContext = getRecentMessages()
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
  };
}
