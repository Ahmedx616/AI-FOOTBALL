import { Router, type IRouter } from "express";
import { fetchLeagues } from "../../lib/football-api.js";

const router: IRouter = Router();

router.get("/leagues", async (req, res): Promise<void> => {
  try {
    const raw = await fetchLeagues();
    // Return all active leagues, prioritize well-known ones at the top
    const TOP_LEAGUE_IDS = [39, 140, 135, 78, 61, 2, 3, 848, 1, 4, 5, 6, 9, 10, 11, 13, 71, 128, 262, 253];
    const leagues = raw
      .map((l: any) => ({
        id: l.league.id,
        name: l.league.name,
        logo: l.league.logo,
        country: l.country?.name ?? null,
        flag: l.country?.flag ?? null,
        priority: TOP_LEAGUE_IDS.indexOf(l.league.id),
      }))
      .sort((a: any, b: any) => {
        if (a.priority !== -1 && b.priority !== -1) return a.priority - b.priority;
        if (a.priority !== -1) return -1;
        if (b.priority !== -1) return 1;
        return (a.name as string).localeCompare(b.name as string);
      })
      .map(({ priority: _p, ...rest }: any) => rest);
    res.json(leagues);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch leagues");
    res.status(500).json({ error: "Failed to fetch leagues" });
  }
});

export default router;
