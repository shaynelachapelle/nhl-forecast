import "server-only";
import { cacheLife } from "next/cache";
import { type Game, type GameRow, isUpcoming, selectGames, toGame } from "@/lib/data";
import { db, primaryModel } from "@/lib/db";
import { isFinal } from "@/lib/forecast";

type TeamRecord = { wins: number; losses: number; otLosses: number };

export type TeamPage = {
  division: string | null;
  record: TeamRecord;
  rating: { value: number; rank: number; teams: number } | null;
  // After each game this season, oldest first.
  ratings: { date: string; rating: number }[];
  upcoming: Game[];
  // This season's finished games, newest first.
  past: Game[];
};

type LatestRating = {
  teamId: number;
  conference: string | null;
  division: string | null;
  rating: number;
  rank: number;
};

export type RatedTeam = LatestRating & {
  // Over the last 7 days; null before the season's first game.
  change: number | null;
  // After each game this season, oldest first.
  trend: number[];
  record: TeamRecord;
  next: Game | null;
};

const UPCOMING_GAMES = 5;
const NO_GAMES: TeamRecord = { wins: 0, losses: 0, otLosses: 0 };

const currentSeason = () => db()`(select max(season) from team_seasons)`;

export async function getTeamIds(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  const rows = await db()<{ team_id: number }[]>`
    select team_id from team_seasons where season = ${currentSeason()} order by team_id
  `;
  return rows.map((r) => r.team_id);
}

// Every current team's latest rating, ranked.
export async function getLatestRatings(): Promise<LatestRating[]> {
  "use cache";
  cacheLife("live");
  return db()<LatestRating[]>`
    select s.team_id as "teamId", s.conference, s.division, r.rating_post as rating,
           rank() over (order by r.rating_post desc)::int as rank
    from team_seasons s
    cross join lateral (
      select rating_post from ratings_history
      where model_version = ${primaryModel()} and team_id = s.team_id
      order by as_of desc limit 1
    ) r
    where s.season = ${currentSeason()}
    order by rank
  `;
}

// Every team's regular-season record.
async function getRecords(): Promise<Record<number, TeamRecord>> {
  "use cache";
  cacheLife("live");
  const rows = await db()<(TeamRecord & { teamId: number })[]>`
    select t.team_id as "teamId",
           count(*) filter (where t.won)::int as wins,
           count(*) filter (where not t.won and g.last_period_type = 'REG')::int as losses,
           count(*) filter (where not t.won and g.last_period_type is distinct from 'REG')::int
             as "otLosses"
    from games g
    cross join lateral (
      values (g.home_team_id, g.home_win), (g.away_team_id, not g.home_win)
    ) t (team_id, won)
    where g.season = ${currentSeason()} and g.game_type = 2 and g.home_win is not null
    group by t.team_id
  `;
  return Object.fromEntries(rows.map(({ teamId, ...record }) => [teamId, record]));
}

export async function getTeamRatings(): Promise<{ teams: RatedTeam[]; through: string | null }> {
  "use cache";
  cacheLife("live");
  const sql = db();

  const [latest, history, records, nextGames] = await Promise.all([
    getLatestRatings(),
    sql<{ teamId: number; trend: number[]; weekAgo: number; through: string }[]>`
      select r.team_id as "teamId",
             array_agg(round(r.rating_post)::int order by r.as_of, r.game_id) as trend,
             coalesce(
               (array_agg(r.rating_post order by r.as_of desc, r.game_id desc)
                 filter (where r.as_of <= now() - interval '7 days'))[1],
               (array_agg(r.rating_pre order by r.as_of, r.game_id))[1]
             ) as "weekAgo",
             max(g.game_date)::text as through
      from ratings_history r
      join games g using (game_id)
      where r.model_version = ${primaryModel()} and g.season = ${currentSeason()}
      group by r.team_id
      order by through desc
    `,
    getRecords(),
    // Each team's next game.
    sql<GameRow[]>`
      ${selectGames()}
      where g.game_id in (
        select distinct on (t.team_id) g.game_id
        from games g
        cross join lateral (values (g.home_team_id), (g.away_team_id)) t (team_id)
        where g.season = ${currentSeason()} and g.game_type in (2, 3) and ${isUpcoming()}
        order by t.team_id, g.start_time_utc, g.game_id
      )
      order by g.start_time_utc, g.game_id
    `,
  ]);

  const games = nextGames.map(toGame);
  const teams = latest.map((t) => {
    const h = history.find((r) => r.teamId === t.teamId);
    return {
      ...t,
      change: h ? t.rating - h.weekAgo : null,
      trend: h?.trend ?? [],
      record: records[t.teamId] ?? NO_GAMES,
      next: games.find((g) => g.homeTeamId === t.teamId || g.awayTeamId === t.teamId) ?? null,
    };
  });
  return { teams, through: history[0]?.through ?? null };
}

export async function getTeamPage(teamId: number): Promise<TeamPage | null> {
  "use cache";
  cacheLife("live");
  const sql = db();

  const [[season], ratings, latest, records, games] = await Promise.all([
    sql<{ division: string | null }[]>`
      select division from team_seasons where team_id = ${teamId} and season = ${currentSeason()}
    `,
    sql<{ date: string; rating: number }[]>`
      select g.game_date::text as date, r.rating_post as rating
      from ratings_history r
      join games g using (game_id)
      where r.model_version = ${primaryModel()} and r.team_id = ${teamId}
        and g.season = ${currentSeason()}
      order by r.as_of, r.game_id
    `,
    getLatestRatings(),
    getRecords(),
    sql<GameRow[]>`
      ${selectGames()}
      where g.season = ${currentSeason()} and g.game_type in (2, 3)
        and ${teamId} in (g.home_team_id, g.away_team_id)
      order by g.start_time_utc, g.game_id
    `,
  ]);
  if (!season) return null;

  const mine = latest.find((r) => r.teamId === teamId);

  return {
    division: season.division,
    record: records[teamId] ?? NO_GAMES,
    rating: mine ? { value: mine.rating, rank: mine.rank, teams: latest.length } : null,
    ratings,
    upcoming: games
      .filter((r) => r.upcoming)
      .slice(0, UPCOMING_GAMES)
      .map(toGame),
    past: games
      .filter((r) => isFinal(r.game_state))
      .map(toGame)
      .reverse(),
  };
}
