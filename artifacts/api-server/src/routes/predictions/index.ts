import { Router, type IRouter } from "express";
import { GetFixturePredictionParams } from "@workspace/api-zod";
import {
  fetchFixtureById,
  fetchTeamLastMatches,
  fetchH2H,
  computeForm,
} from "../../lib/football-api.js";
import { generatePrediction } from "../../lib/gemini.js";

const router: IRouter = Router();

router.get("/fixtures/:id/prediction", async (req, res): Promise<void> => {
  const params = GetFixturePredictionParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid fixture id" });
    return;
  }

  try {
    const raw = await fetchFixtureById(params.data.id);
    if (!raw) {
      res.status(404).json({ error: "Fixture not found" });
      return;
    }

    const homeId = raw.teams.home.id;
    const awayId = raw.teams.away.id;
    const homeName = raw.teams.home.name;
    const awayName = raw.teams.away.name;
    const leagueName = raw.league.name;

    const [homeMatches, awayMatches, h2hMatches] = await Promise.all([
      fetchTeamLastMatches(homeId, 7),
      fetchTeamLastMatches(awayId, 7),
      fetchH2H(homeId, awayId, 5),
    ]);

    const homeForm = computeForm(homeMatches, homeId);
    const awayForm = computeForm(awayMatches, awayId);

    const h2hSummary = h2hMatches.slice(0, 5).map((m: any) => {
      const isHome = m.teams.home.id === homeId;
      return `${m.teams.home.name} ${m.goals.home ?? 0}-${m.goals.away ?? 0} ${m.teams.away.name}`;
    }).join(", ");

    const prompt = `You are an expert football analyst. Analyze this upcoming match and provide predictions for 10 betting markets.

Match: ${homeName} vs ${awayName}
League: ${leagueName}

${homeName} recent form (last 5): W=${homeForm.wins} D=${homeForm.draws} L=${homeForm.losses}, GF=${homeForm.goalsFor} GA=${homeForm.goalsAgainst}, Form string: ${homeForm.form}

${awayName} recent form (last 5): W=${awayForm.wins} D=${awayForm.draws} L=${awayForm.losses}, GF=${awayForm.goalsFor} GA=${awayForm.goalsAgainst}, Form string: ${awayForm.form}

Head to Head (last 5): ${h2hSummary || "No data available"}

Return a JSON object with exactly this structure:
{
  "topPick": "string - the single best bet recommendation in one sentence",
  "overallAnalysis": "string - 2-3 sentence match analysis",
  "markets": [
    {
      "market": "Match Result (1X2)",
      "icon": "⚽",
      "options": [
        {"label": "${homeName}", "percentage": 45},
        {"label": "Draw", "percentage": 25},
        {"label": "${awayName}", "percentage": 30}
      ],
      "recommended": "${homeName}",
      "reasoning": "Brief reasoning",
      "confidence": 72
    }
  ],
  "generatedAt": "${new Date().toISOString()}"
}

Provide exactly 10 markets covering: Match Result (1X2), Both Teams to Score, Over/Under 2.5 Goals, Over/Under 1.5 Goals, Asian Handicap, Correct Score, First Team to Score, Double Chance, Half Time/Full Time, Total Corners Over/Under.

All percentages in each market must sum to 100. Confidence must be 40-95. Be analytical and use the provided stats.`;

    const raw_json = await generatePrediction(prompt);

    let prediction;
    try {
      prediction = JSON.parse(raw_json);
    } catch {
      res.status(500).json({ error: "Failed to parse AI prediction" });
      return;
    }

    prediction.generatedAt = new Date().toISOString();
    res.json(prediction);
  } catch (err) {
    req.log.error({ err }, "Failed to generate prediction");
    res.status(500).json({ error: "Failed to generate prediction" });
  }
});

export default router;
