import "server-only";
import { cacheLife } from "next/cache";
import { db, primaryModel } from "@/lib/db";
import { isFinal } from "@/lib/forecast";

export type Game = {
  gameId: number;
  // The local date at the venue, e.g. "2026-11-21".
  gameDate: string;
  startTimeUtc: string;
  state: string;
  homeTeamId: number;
  awayTeamId: number;
  homeAbbrev: string;
  awayAbbrev: string;
  homeScore: number | null;
  awayScore: number | null;
  lastPeriodType: string | null;
  // The primary model's official forecast; null until the game enters the forecast window.
  pHomeWin: number | null;
  // Not final 3.5 hours after puck drop, when even a shootout would be over.
  awaitingFinal: boolean;
};

export type Tonight = {
  upcoming: Game[];
  // Finished games from the most recent day that has any.
  results: Game[];
  resultsDate: string | null;
  updatedAt: string | null;
  stale: boolean;
  record: { games: number; correct: number };
};

export type GameRow = {
  game_id: string | number;
  game_date: string;
  start_time_utc: Date;
  game_state: string;
  game_type: number;
  home_team_id: number;
  away_team_id: number;
  home_abbrev: string;
  away_abbrev: string;
  home_score: number | null;
  away_score: number | null;
  last_period_type: string | null;
  p_home_win: number | null;
  started_long_ago: boolean;
  started_hours_ago: boolean;
};

// Games with team abbreviations and the primary model's forecast; add `where` and `order by`.
export function selectGames() {
  return db()`
    select g.game_id, g.game_date::text as game_date, g.start_time_utc, g.game_state, g.game_type, g.home_team_id, g.away_team_id,
           h.abbrev as home_abbrev, v.abbrev as away_abbrev,
           g.home_score, g.away_score, g.last_period_type, o.p_home_win,
           g.start_time_utc < now() - interval '6 hours' as started_long_ago,
           g.start_time_utc < now() - interval '3 hours 30 minutes' as started_hours_ago
    from games g
    join teams h on h.team_id = g.home_team_id
    join teams v on v.team_id = g.away_team_id
    left join official_predictions o
      on o.game_id = g.game_id and o.model_version = ${primaryModel()}
  `;
}

export function toGame(r: GameRow): Game {
  return {
    gameId: Number(r.game_id),
    gameDate: r.game_date,
    startTimeUtc: r.start_time_utc.toISOString(),
    state: r.game_state,
    homeTeamId: r.home_team_id,
    awayTeamId: r.away_team_id,
    homeAbbrev: r.home_abbrev,
    awayAbbrev: r.away_abbrev,
    homeScore: r.home_score,
    awayScore: r.away_score,
    lastPeriodType: r.last_period_type,
    pHomeWin: r.p_home_win,
    awaitingFinal: !isFinal(r.game_state) && r.started_hours_ago,
  };
}

// A game 6+ hours past puck drop can't still be live; if it isn't marked final, the schedule
// data is stale (no score refresh has run), so it's left out rather than shown as upcoming.
export function isUpcoming(r: GameRow): boolean {
  return !isFinal(r.game_state) && !r.started_long_ago;
}

export async function getTonight(): Promise<Tonight> {
  "use cache";
  cacheLife("minutes");
  const sql = db();

  // Games from the last 30 hours (recent results) through the next 60 (two evenings ahead).
  const rows = await sql<GameRow[]>`
    ${selectGames()}
    where g.game_type in (2, 3)
      and g.start_time_utc >= now() - interval '30 hours'
      and g.start_time_utc < now() + interval '60 hours'
    order by g.start_time_utc, g.game_id
  `;

  const [status] = await sql<
    { updated_at: Date | null; stale: boolean; games: number; correct: number }[]
  >`
    with last_run as (
      select max(finished_at) as finished_at from job_runs
      where job = 'daily' and status in ('ok', 'validation_failed')
    ),
    scored as (
      select (o.p_home_win >= 0.5) = g.home_win as correct
      from official_predictions o join games g using (game_id)
      where o.model_version = ${primaryModel()} and g.home_win is not null
    )
    select l.finished_at as updated_at,
           coalesce(l.finished_at < now() - interval '26 hours', true) as stale,
           (select count(*)::int from scored) as games,
           (select count(*)::int from scored where correct) as correct
    from last_run l
  `;

  const finals = rows.filter((r) => isFinal(r.game_state)).map(toGame);
  const resultsDate = finals.reduce<string | null>(
    (latest, g) => (latest === null || g.gameDate > latest ? g.gameDate : latest),
    null,
  );

  return {
    upcoming: rows.filter(isUpcoming).map(toGame),
    results: finals.filter((g) => g.gameDate === resultsDate).reverse(),
    resultsDate,
    updatedAt: status?.updated_at ? status.updated_at.toISOString() : null,
    stale: status?.stale ?? true,
    record: { games: status?.games ?? 0, correct: status?.correct ?? 0 },
  };
}
