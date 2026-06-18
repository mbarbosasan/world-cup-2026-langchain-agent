import { tool } from "@langchain/core/tools";
import { z } from "zod";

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
    rationale: "Elenco tecnicamente excelente, especialmente do meio para frente, mas precisa de consistencia tatica.",
  },
  {
    team: "Holanda",
    probability: 5,
    tier: "outsider",
    rationale: "Defesa forte e boa escola tatica, com menor profundidade ofensiva que os favoritos.",
  },
];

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
        "estabilidade tatica e do treinador",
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

export const worldCupTools = [getTeamProbability, getFavoritesRanking, explainProbabilityCriteria];
