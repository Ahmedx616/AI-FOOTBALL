const BASE_URL = "https://v3.football.api-sports.io";
const apiKey = process.env.FOOTBALL_API_KEY;

// Simple in-memory cache
interface CacheEntry { data: any; expiresAt: number; }
const cache = new Map<string, CacheEntry>();

function getCache(key: string): any | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) { cache.delete(key); return null; }
  return entry.data;
}

function setCache(key: string, data: any, ttlMs: number) {
  cache.set(key, { data, expiresAt: Date.now() + ttlMs });
}

const TTL = {
  LEAGUES: 24 * 60 * 60 * 1000,       // 24h — leagues rarely change
  FIXTURES_DAY: 5 * 60 * 1000,         // 5min — live matches update often
  FIXTURE_DETAIL: 2 * 60 * 1000,       // 2min — single fixture
  TEAM_FORM: 60 * 60 * 1000,           // 1h — recent form
  H2H: 60 * 60 * 1000,                 // 1h — head-to-head history
};

async function apiFetch(path: string): Promise<any> {
  if (!apiKey) throw new Error("FOOTBALL_API_KEY is not set");
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { "x-apisports-key": apiKey },
  });
  if (!res.ok) throw new Error(`API-Football error: ${res.status}`);
  return res.json() as Promise<any>;
}

async function cachedFetch(path: string, ttlMs: number): Promise<any> {
  const cached = getCache(path);
  if (cached !== null) return cached;
  const data = await apiFetch(path);
  setCache(path, data, ttlMs);
  return data;
}

export async function fetchFixturesByDate(date: string) {
  const data = await cachedFetch(`/fixtures?date=${date}`, TTL.FIXTURES_DAY);
  return data.response ?? [];
}

export async function fetchFixtureById(id: number) {
  const data = await cachedFetch(`/fixtures?id=${id}`, TTL.FIXTURE_DETAIL);
  return data.response?.[0] ?? null;
}

export async function fetchTeamLastMatches(teamId: number, last = 5) {
  const data = await cachedFetch(`/fixtures?team=${teamId}&last=${last}&status=FT`, TTL.TEAM_FORM);
  return data.response ?? [];
}

export async function fetchH2H(home: number, away: number, last = 5) {
  const data = await cachedFetch(`/fixtures/headtohead?h2h=${home}-${away}&last=${last}&status=FT`, TTL.H2H);
  return data.response ?? [];
}

export async function fetchLeagues() {
  const data = await cachedFetch(`/leagues?current=true&type=League`, TTL.LEAGUES);
  return data.response ?? [];
}

export function mapFixture(raw: any) {
  const f = raw.fixture;
  const l = raw.league;
  const t = raw.teams;
  const g = raw.goals;
  return {
    id: f.id,
    homeTeam: { id: t.home.id, name: t.home.name, logo: t.home.logo },
    awayTeam: { id: t.away.id, name: t.away.name, logo: t.away.logo },
    homeGoals: g.home ?? null,
    awayGoals: g.away ?? null,
    statusShort: f.status.short ?? null,
    elapsed: f.status.elapsed ?? null,
    date: f.date ?? null,
    venue: f.venue?.name ?? null,
    leagueId: l.id,
    leagueName: l.name,
    leagueLogo: l.logo ?? null,
    leagueFlag: l.flag ?? null,
  };
}

export function computeForm(matches: any[], teamId: number) {
  let wins = 0, draws = 0, losses = 0, goalsFor = 0, goalsAgainst = 0;
  let formStr = "";
  for (const m of matches.slice(0, 5)) {
    const isHome = m.teams.home.id === teamId;
    const gf = isHome ? (m.goals.home ?? 0) : (m.goals.away ?? 0);
    const ga = isHome ? (m.goals.away ?? 0) : (m.goals.home ?? 0);
    goalsFor += gf;
    goalsAgainst += ga;
    if (gf > ga) { wins++; formStr += "W"; }
    else if (gf === ga) { draws++; formStr += "D"; }
    else { losses++; formStr += "L"; }
  }
  return { wins, draws, losses, goalsFor, goalsAgainst, form: formStr };
}
