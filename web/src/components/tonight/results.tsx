import { CallMark } from "@/components/icons";
import { TeamLink } from "@/components/team-link";
import type { Game } from "@/lib/data";
import { calledIt, favorite, finalSuffix, split as splitOf } from "@/lib/forecast";
import { team } from "@/lib/teams";

export function Results({ games }: { games: Game[] }) {
  if (games.length === 0) {
    return <p className="text-sm text-muted-foreground">No finished games in the last day.</p>;
  }
  return (
    <ul className="flex flex-col">
      {games.map((g) => (
        <ResultRow key={g.gameId} game={g} />
      ))}
    </ul>
  );
}

function ResultRow({ game: g }: { game: Game }) {
  const home = { ...team(g.homeTeamId, g.homeAbbrev), score: g.homeScore ?? 0 };
  const away = { ...team(g.awayTeamId, g.awayAbbrev), score: g.awayScore ?? 0 };
  const [winner, loser] = home.score > away.score ? [home, away] : [away, home];
  const suffix = finalSuffix(g.lastPeriodType);

  let said = <span>No forecast</span>;
  let icon = null;
  if (g.pHomeWin !== null) {
    const fav = favorite(splitOf(g.pHomeWin));
    const pick = fav.side === "home" ? home : away;
    said = (
      <span>
        We said <TeamLink teamId={pick.id}>{pick.abbrev}</TeamLink> {fav.percent}%
      </span>
    );
    icon = <CallMark called={calledIt(g.pHomeWin, home.score, away.score)} />;
  }

  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-3 border-b border-border py-2 last:border-b-0">
      <span className="font-num font-semibold tabular-nums">
        <TeamLink teamId={winner.id}>{winner.abbrev}</TeamLink> {winner.score},{" "}
        <TeamLink teamId={loser.id}>{loser.abbrev}</TeamLink> {loser.score}
        {suffix && <span className="font-normal text-muted-foreground"> {suffix}</span>}
      </span>
      <span className="row-span-2">{icon}</span>
      <span className="text-sm text-muted-foreground">{said}</span>
    </li>
  );
}
