"use client";

import { CallMark } from "@/components/icons";
import { ShowMore, usePaged } from "@/components/show-more";
import { TeamLink } from "@/components/team-link";
import { STRIPE_HOVER_ROOM, TeamStripe } from "@/components/team-stripe";
import type { Game } from "@/lib/data";
import { gameDateShort } from "@/lib/dates";
import { calledIt, finalSuffix, split } from "@/lib/forecast";
import { team } from "@/lib/teams";
import { cn } from "@/lib/utils";

// Every probability is this team's own chance, so no one has to work out which side it belongs to.
export function PastGames({ teamId, games }: { teamId: number; games: Game[] }) {
  const { shown, more } = usePaged(games);
  if (games.length === 0) {
    return <p className="text-sm text-muted-foreground">No games played yet this season.</p>;
  }
  const abbrev = team(teamId).abbrev;
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left font-num text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <th className="py-2 pr-3 font-semibold">Date</th>
              <th className="py-2 pr-3 font-semibold">Game</th>
              <th className="py-2 pr-3 font-semibold">{abbrev}&apos;s chance</th>
              <th className="py-2 pr-3 font-semibold">Result</th>
              <th className="py-2 font-semibold">
                <span className="sr-only">Called it</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((g) => (
              <Row key={g.gameId} teamId={teamId} game={g} />
            ))}
          </tbody>
        </table>
      </div>
      <ShowMore {...more} />
    </div>
  );
}

function Row({ teamId, game: g }: { teamId: number; game: Game }) {
  const atHome = g.homeTeamId === teamId;
  const opponent = atHome ? team(g.awayTeamId, g.awayAbbrev) : team(g.homeTeamId, g.homeAbbrev);
  const homeScore = g.homeScore ?? 0;
  const awayScore = g.awayScore ?? 0;
  const [ours, theirs] = atHome ? [homeScore, awayScore] : [awayScore, homeScore];
  const chance = g.pHomeWin === null ? null : split(g.pHomeWin)[atHome ? "home" : "away"];
  const suffix = finalSuffix(g.lastPeriodType);

  return (
    <tr className="border-b border-border last:border-b-0">
      <td className="py-2 pr-3 whitespace-nowrap text-muted-foreground">
        {gameDateShort(g.gameDate)}
      </td>
      <td className="py-2 pr-3 whitespace-nowrap">
        <span className="mr-1 text-muted-foreground">{atHome ? "vs" : "at"}</span>
        <TeamLink
          teamId={opponent.id}
          hover="stripe"
          className={cn("font-num font-semibold", STRIPE_HOVER_ROOM)}
        >
          <TeamStripe {...opponent.display} />
          {opponent.abbrev}
        </TeamLink>
      </td>
      <td className="py-2 pr-3 font-num whitespace-nowrap tabular-nums">
        {chance === null ? <span className="text-muted-foreground">–</span> : `${chance}%`}
      </td>
      <td className="py-2 pr-3 font-num whitespace-nowrap tabular-nums">
        <span className="font-semibold">{ours > theirs ? "W" : "L"}</span> {ours}–{theirs}
        {suffix && <span className="text-muted-foreground"> {suffix}</span>}
      </td>
      <td className="py-2 text-right">
        {g.pHomeWin !== null && (
          <CallMark called={calledIt(g.pHomeWin, homeScore, awayScore)} className="inline" />
        )}
      </td>
    </tr>
  );
}
