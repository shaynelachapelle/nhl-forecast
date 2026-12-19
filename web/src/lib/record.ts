import "server-only";
import { cacheLife } from "next/cache";
import { db, primaryModel } from "@/lib/db";
import { calledIt } from "@/lib/forecast";

export type ScoredGame = {
  gameId: number;
  gameDate: string;
  homeTeamId: number;
  awayTeamId: number;
  homeAbbrev: string;
  awayAbbrev: string;
  homeScore: number;
  awayScore: number;
  lastPeriodType: string | null;
  pHomeWin: number;
};

export type TrackRecord = {
  // Newest first.
  games: ScoredGame[];
  summary: { correct: number; logLoss: number; brier: number } | null;
  // Running log loss after each game day.
  season: { date: string; logLoss: number; games: number }[];
  // The favorite's forecast, binned: what we said on average vs. how often they won.
  calibration: { label: string; predicted: number; actual: number; games: number }[];
};

type Row = {
  game_id: string | number;
  game_date: string;
  home_team_id: number;
  away_team_id: number;
  home_abbrev: string;
  away_abbrev: string;
  home_score: number;
  away_score: number;
  last_period_type: string | null;
  p_home_win: number;
};

const BINS = [
  { label: "50–54%", lo: 0.5, hi: 0.55 },
  { label: "55–59%", lo: 0.55, hi: 0.6 },
  { label: "60–64%", lo: 0.6, hi: 0.65 },
  { label: "65–69%", lo: 0.65, hi: 0.7 },
  { label: "70%+", lo: 0.7, hi: 1.01 },
];

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export async function getTrackRecord(): Promise<TrackRecord> {
  "use cache";
  cacheLife("minutes");

  const rows = await db()<Row[]>`
    select g.game_id, g.game_date::text as game_date, g.home_team_id, g.away_team_id,
           h.abbrev as home_abbrev, v.abbrev as away_abbrev,
           g.home_score, g.away_score, g.last_period_type, o.p_home_win
    from official_predictions o
    join games g using (game_id)
    join teams h on h.team_id = g.home_team_id
    join teams v on v.team_id = g.away_team_id
    where o.model_version = ${primaryModel()} and g.home_win is not null
    order by g.start_time_utc desc, g.game_id desc
  `;

  const games: ScoredGame[] = rows.map((r) => ({
    gameId: Number(r.game_id),
    gameDate: r.game_date,
    homeTeamId: r.home_team_id,
    awayTeamId: r.away_team_id,
    homeAbbrev: r.home_abbrev,
    awayAbbrev: r.away_abbrev,
    homeScore: r.home_score,
    awayScore: r.away_score,
    lastPeriodType: r.last_period_type,
    pHomeWin: r.p_home_win,
  }));

  if (games.length === 0) return { games, summary: null, season: [], calibration: [] };

  const scored = games.map((g) => {
    const homeWon = g.homeScore > g.awayScore;
    return {
      date: g.gameDate,
      // The pick is the favorite, so "called it" is also "the favorite won".
      called: calledIt(g.pHomeWin, g.homeScore, g.awayScore),
      logLoss: -Math.log(homeWon ? g.pHomeWin : 1 - g.pHomeWin),
      brier: (g.pHomeWin - (homeWon ? 1 : 0)) ** 2,
      pFavorite: Math.max(g.pHomeWin, 1 - g.pHomeWin),
    };
  });

  const season: TrackRecord["season"] = [];
  let total = 0;
  scored.toReversed().forEach((s, i) => {
    total += s.logLoss;
    const point = { date: s.date, logLoss: total / (i + 1), games: i + 1 };
    if (season.at(-1)?.date === s.date) season[season.length - 1] = point;
    else season.push(point);
  });

  const calibration = BINS.map((b) => ({
    label: b.label,
    games: scored.filter((s) => s.pFavorite >= b.lo && s.pFavorite < b.hi),
  }))
    .filter((b) => b.games.length > 0)
    .map((b) => ({
      label: b.label,
      predicted: mean(b.games.map((s) => s.pFavorite)),
      actual: mean(b.games.map((s) => (s.called ? 1 : 0))),
      games: b.games.length,
    }));

  return {
    games,
    summary: {
      correct: scored.filter((s) => s.called).length,
      logLoss: mean(scored.map((s) => s.logLoss)),
      brier: mean(scored.map((s) => s.brier)),
    },
    season,
    calibration,
  };
}
