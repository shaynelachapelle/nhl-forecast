"use client";

import { useState } from "react";
import { CallMark } from "@/components/icons";
import { ShowMore, usePaged } from "@/components/show-more";
import { TeamLink } from "@/components/team-link";
import { STRIPE_HOVER_ROOM, TeamStripe } from "@/components/team-stripe";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { gameDateShort } from "@/lib/dates";
import { calledIt, countCalled, favorite, finalSuffix, split as splitOf } from "@/lib/forecast";
import type { ScoredGame } from "@/lib/record";
import { team } from "@/lib/teams";

const ALL = "all";

export function GamesTable({ games }: { games: ScoredGame[] }) {
  const [filter, setFilter] = useState(ALL);

  const teamIds = new Set(games.flatMap((g) => [g.homeTeamId, g.awayTeamId]));
  const items = [
    { value: ALL, label: "All teams" },
    ...[...teamIds]
      .map((id) => ({ value: String(id), label: `${team(id).place} ${team(id).name}` }))
      .sort((a, b) => a.label.localeCompare(b.label)),
  ];
  const filtered =
    filter === ALL
      ? games
      : games.filter((g) => String(g.homeTeamId) === filter || String(g.awayTeamId) === filter);
  const { called } = countCalled(filtered);
  const { shown, more, reset } = usePaged(filtered);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span id="team-filter-label">Team</span>
          <Select
            items={items}
            value={filter}
            onValueChange={(v) => {
              setFilter(v ?? ALL);
              reset();
            }}
          >
            <SelectTrigger
              aria-labelledby="team-filter-label"
              className="h-9 min-w-52 bg-card text-foreground"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {items.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <p className="text-sm text-muted-foreground">
          Called{" "}
          <span className="font-num font-semibold text-foreground tabular-nums">{called}</span> of{" "}
          <span className="font-num tabular-nums">{filtered.length}</span>
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border text-left font-num text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <th className="py-2 pr-3 font-semibold">Date</th>
              <th className="py-2 pr-3 font-semibold">Game</th>
              <th className="py-2 pr-3 font-semibold">We said</th>
              <th className="py-2 pr-3 font-semibold">Result</th>
              <th className="py-2 font-semibold">
                <span className="sr-only">Called it</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((g) => (
              <Row key={g.gameId} game={g} />
            ))}
          </tbody>
        </table>
      </div>

      <ShowMore {...more} />
    </div>
  );
}

function Row({ game: g }: { game: ScoredGame }) {
  const home = { ...team(g.homeTeamId, g.homeAbbrev), score: g.homeScore };
  const away = { ...team(g.awayTeamId, g.awayAbbrev), score: g.awayScore };
  const fav = favorite(splitOf(g.pHomeWin));
  const pick = fav.side === "home" ? home : away;
  const [winner, loser] = home.score > away.score ? [home, away] : [away, home];
  const suffix = finalSuffix(g.lastPeriodType);

  return (
    <tr className="border-b border-border last:border-b-0">
      <td className="py-2 pr-3 whitespace-nowrap text-muted-foreground">
        {gameDateShort(g.gameDate)}
      </td>
      <td className="py-2 pr-3 font-num font-semibold whitespace-nowrap">
        <TeamLink teamId={away.id} hover="stripe" className={STRIPE_HOVER_ROOM}>
          <TeamStripe {...away.display} />
          {away.abbrev}
        </TeamLink>
        <span className="mx-1 font-sans font-normal text-muted-foreground">at</span>
        <TeamLink teamId={home.id} hover="stripe" className={STRIPE_HOVER_ROOM}>
          <TeamStripe {...home.display} />
          {home.abbrev}
        </TeamLink>
      </td>
      <td className="py-2 pr-3 whitespace-nowrap">
        <span className="font-num font-semibold">
          <TeamStripe {...pick.display} />
          {pick.abbrev}
        </span>{" "}
        <span className="font-num tabular-nums">{fav.percent}%</span>
      </td>
      <td className="py-2 pr-3 font-num whitespace-nowrap tabular-nums">
        <TeamStripe {...winner.display} />
        {winner.abbrev} {winner.score}–{loser.score}
        {suffix && <span className="text-muted-foreground"> {suffix}</span>}
      </td>
      <td className="py-2 text-right">
        <CallMark called={calledIt(g.pHomeWin, g.homeScore, g.awayScore)} className="inline" />
      </td>
    </tr>
  );
}
