import "server-only";
import { cacheLife } from "next/cache";
import { type Game, type GameRow, isUpcoming, selectGames, toGame } from "@/lib/data";
import { db, primaryModel } from "@/lib/db";
import { isFinal } from "@/lib/forecast";

export type TeamPage = {
  division: string | null;
  record: { wins: number; losses: number; otLosses: number };
  rating: { value: number; rank: number; teams: number } | null;
  // After each game this season, oldest first.
  ratings: { date: string; rating: number }[];
  upcoming: Game[];
  // This season's finished games, newest first.
  past: Game[];
};

type LatestRating = { teamId: number; value: number; rank: number };

const UPCOMING_GAMES = 5;
const REGULAR_SEASON = 2;

const currentSeason = () => db()`(select max(season) from team_seasons)`;

export async function getTeamIds(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  const rows = await db()<{ team_id: number }[]>`
    select team_id from team_seasons where season = ${currentSeason()} order by team_id
  `;
  return rows.map((r) => r.team_id);
}

// Every current team's latest rating, ranked; shared by all team pages.
export async function getLatestRatings(): Promise<LatestRating[]> {
  "use cache";
  cacheLife("minutes");
  return db()<LatestRating[]>`
    select s.team_id as "teamId", r.rating_post as value,
           rank() over (order by r.rating_post desc)::int as rank
    from team_seasons s
    cross join lateral (
      select rating_post from ratings_history
      where model_version = ${primaryModel()} and team_id = s.team_id
      order by as_of desc limit 1
    ) r
    where s.season = ${currentSeason()}
  `;
}

export async function getTeamPage(teamId: number): Promise<TeamPage | null> {
  "use cache";
  cacheLife("minutes");
  const sql = db();

  const [[season], ratings, latest, games] = await Promise.all([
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
    sql<GameRow[]>`
      ${selectGames()}
      where g.season = ${currentSeason()} and g.game_type in (2, 3)
        and ${teamId} in (g.home_team_id, g.away_team_id)
      order by g.start_time_utc, g.game_id
    `,
  ]);
  if (!season) return null;

  const finished = games.filter((r) => isFinal(r.game_state));
  const record = { wins: 0, losses: 0, otLosses: 0 };
  for (const r of finished) {
    if (r.game_type !== REGULAR_SEASON) continue;
    const [ours, theirs] =
      r.home_team_id === teamId ? [r.home_score, r.away_score] : [r.away_score, r.home_score];
    if ((ours ?? 0) > (theirs ?? 0)) record.wins += 1;
    else if (r.last_period_type === "REG") record.losses += 1;
    else record.otLosses += 1;
  }
  const mine = latest.find((r) => r.teamId === teamId);

  return {
    division: season.division,
    record,
    rating: mine ? { value: mine.value, rank: mine.rank, teams: latest.length } : null,
    ratings,
    upcoming: games.filter(isUpcoming).slice(0, UPCOMING_GAMES).map(toGame),
    past: finished.map(toGame).reverse(),
  };
}
