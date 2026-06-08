import { Router, type IRouter } from "express";
import { format } from "date-fns";
import {
  GetFixturesQueryParams,
  GetFixtureParams,
  GetFixtureStatsParams,
} from "@workspace/api-zod";
import {
  fetchFixturesByDate,
  fetchFixtureById,
  fetchTeamLastMatches,
  fetchH2H,
  mapFixture,
  computeForm,
} from "../../lib/football-api.js";

const router: IRouter = Router();

router.get("/fixtures", async (req, res): Promise<void> => {
  const query = GetFixturesQueryParams.safeParse(req.query);
  const today = format(new Date(), "yyyy-MM-dd");
  const date = query.success && query.data.date ? query.data.date : today;

  try {
    const raw = await fetchFixturesByDate(date);
    const fixtures = raw.map(mapFixture);
    res.json(fixtures);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch fixtures");
    res.status(500).json({ error: "Failed to fetch fixtures" });
  }
});

router.get("/fixtures/:id", async (req, res): Promise<void> => {
  const params = GetFixtureParams.safeParse(req.params);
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
    res.json(mapFixture(raw));
  } catch (err) {
    req.log.error({ err }, "Failed to fetch fixture");
    res.status(500).json({ error: "Failed to fetch fixture" });
  }
});

router.get("/fixtures/:id/stats", async (req, res): Promise<void> => {
  const params = GetFixtureStatsParams.safeParse(req.params);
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

    const [homeMatches, awayMatches, h2hMatches] = await Promise.all([
      fetchTeamLastMatches(homeId),
      fetchTeamLastMatches(awayId),
      fetchH2H(homeId, awayId),
    ]);

    const homeFormData = computeForm(homeMatches, homeId);
    const awayFormData = computeForm(awayMatches, awayId);

    const h2h = h2hMatches.slice(0, 5).map((m: any) => ({
      date: m.fixture.date,
      homeTeam: m.teams.home.name,
      awayTeam: m.teams.away.name,
      homeGoals: m.goals.home ?? 0,
      awayGoals: m.goals.away ?? 0,
    }));

    res.json({
      homeForm: { team: raw.teams.home.name, ...homeFormData },
      awayForm: { team: raw.teams.away.name, ...awayFormData },
      h2h,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch fixture stats");
    res.status(500).json({ error: "Failed to fetch stats" });
  }
});

export default router;
