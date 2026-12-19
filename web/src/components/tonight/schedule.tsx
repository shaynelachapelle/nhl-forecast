"use client";

import type { Game } from "@/lib/data";
import { isLive, label, split as splitOf } from "@/lib/forecast";
import { matchupColors, team } from "@/lib/teams";
import { dayKey, dayLabel, formatTime, useTimeZone } from "@/lib/use-time-zone";
import { cn } from "@/lib/utils";
import { SectionHeading } from "@/components/section-heading";
import { TeamLink } from "@/components/team-link";
import { ProbabilityBar, TeamStripe } from "./probability-bar";

export function Schedule({ games }: { games: Game[] }) {
  const zone = useTimeZone();

  if (games.length === 0) {
    return <p className="py-6 text-muted-foreground">No games in the next two days.</p>;
  }

  const days: { key: string; label: string; games: Game[] }[] = [];
  for (const g of games) {
    const key = dayKey(g.startTimeUtc, zone);
    const last = days.at(-1);
    if (last?.key === key) last.games.push(g);
    else days.push({ key, label: dayLabel(g.startTimeUtc, zone), games: [g] });
  }

  return (
    <div className="flex flex-col gap-6">
      {days.map((day) => (
        <section key={day.key} aria-label={day.label}>
          <SectionHeading>{day.label}</SectionHeading>
          <ul>
            {day.games.map((g) => (
              <GameRow key={g.gameId} game={g} zone={zone} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function GameRow({ game: g, zone }: { game: Game; zone: string }) {
  const home = team(g.homeTeamId, g.homeAbbrev);
  const away = team(g.awayTeamId, g.awayAbbrev);
  const colors = matchupColors(g.homeTeamId, g.awayTeamId);
  const split = g.pHomeWin === null ? null : splitOf(g.pHomeWin);
  const homeFavored = split ? split.home >= split.away : false;
  const time = formatTime(g.startTimeUtc, zone);

  const status = g.awaitingFinal ? (
    <span>Awaiting final</span>
  ) : isLive(g.state) ? (
    // Text first in the DOM so the tag's baseline comes from "LIVE", not the dot; the 1px lift
    // corrects Barlow rounding 1px below the neighbouring Public Sans baseline.
    <span className="inline-flex -translate-y-px flex-row-reverse items-center gap-1.5 font-num font-bold tracking-wider text-live">
      <span>LIVE</span>
      <span className="relative flex size-2" aria-hidden>
        <span className="absolute inline-flex size-full rounded-full bg-live opacity-0 motion-safe:animate-live-ping" />
        <span className="relative inline-flex size-2 rounded-full bg-live" />
      </span>
    </span>
  ) : split ? (
    <span className="font-medium text-foreground">{label(split, home.abbrev, away.abbrev)}</span>
  ) : (
    <span>Forecast pending</span>
  );

  const percent = (value: number | undefined, favored: boolean) => (
    <span
      className={cn(
        "text-center font-num tabular-nums",
        favored ? "font-bold text-foreground" : "text-muted-foreground",
      )}
    >
      {value ?? "–"}
    </span>
  );

  return (
    <li className="flex flex-col gap-1.5 border-b border-border py-3 last:border-b-0">
      <div className="flex justify-between text-xs text-muted-foreground md:hidden">
        <span className="font-num tabular-nums">{time}</span>
        {status}
      </div>
      <div className="grid grid-cols-[2.75rem_2rem_minmax(0,1fr)_2rem_2.75rem] items-center gap-2 md:grid-cols-[4.25rem_minmax(0,1fr)_2rem_minmax(6rem,11rem)_2rem_minmax(0,1fr)_minmax(0,8rem)] md:gap-3">
        <span className="hidden font-num text-muted-foreground tabular-nums md:block">{time}</span>
        <span className="truncate font-num text-base font-semibold md:text-right">
          <TeamLink teamId={g.awayTeamId} hover="stripe">
            <TeamStripe {...colors.away} />
            {away.abbrev}
            <span className="ml-1.5 hidden font-sans text-sm font-normal text-muted-foreground transition-colors duration-200 group-hover/team:text-foreground motion-reduce:transition-none lg:inline">
              {away.name}
            </span>
          </TeamLink>
        </span>
        {percent(split?.away, split !== null && !homeFavored)}
        <ProbabilityBar split={split} colors={colors} />
        {percent(split?.home, homeFavored)}
        <span className="truncate text-right font-num text-base font-semibold md:text-left">
          <TeamLink teamId={g.homeTeamId} hover="stripe">
            <TeamStripe {...colors.home} />
            {home.abbrev}
            <span className="ml-1.5 hidden font-sans text-sm font-normal text-muted-foreground transition-colors duration-200 group-hover/team:text-foreground motion-reduce:transition-none lg:inline">
              {home.name}
            </span>
          </TeamLink>
        </span>
        {/* Same line box as the team cells (font-num, text-base), so baselines match. */}
        <span className="hidden text-right font-num text-base md:block">
          <span className="font-sans text-sm text-muted-foreground">{status}</span>
        </span>
      </div>
    </li>
  );
}
