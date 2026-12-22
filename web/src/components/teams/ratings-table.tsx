"use client";

import { type ReactNode, useState } from "react";
import { InfoTip } from "@/components/info-tip";
import { TeamLink } from "@/components/team-link";
import { STRIPE_HOVER_ROOM, TeamStripe } from "@/components/team-stripe";
import type { Game } from "@/lib/data";
import { fromSide, isLive } from "@/lib/forecast";
import type { RatedTeam } from "@/lib/team";
import { team } from "@/lib/teams";
import { formatDay, useTimeZone } from "@/lib/use-time-zone";
import { cn } from "@/lib/utils";
import { ratingRange, Sparkline } from "./sparkline";

const unique = (names: (string | null)[]) => [...new Set(names)].filter((n) => n !== null).sort();

export function RatingsTable({ teams }: { teams: RatedTeam[] }) {
  const [group, setGroup] = useState<string | null>(null);
  const zone = useTimeZone();
  const shown = group ? teams.filter((t) => t.conference === group || t.division === group) : teams;
  const conferences = unique(teams.map((t) => t.conference));
  // Each conference's divisions together: Atlantic, Metropolitan, Central, Pacific.
  const divisions = conferences.flatMap((c) =>
    unique(teams.filter((t) => t.conference === c).map((t) => t.division)),
  );
  const span = Math.max(...teams.map((t) => ratingRange(t.trend)));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-start gap-3 md:flex-row md:flex-wrap md:items-center md:gap-x-6">
        <FilterButton active={group === null} onClick={() => setGroup(null)}>
          All teams
        </FilterButton>
        <FilterGroup label="Conference" names={conferences} selected={group} onSelect={setGroup} />
        <FilterGroup label="Division" names={divisions} selected={group} onSelect={setGroup} />
      </div>

      {/* Fixed widths, so the columns stay put when a filter changes which names show. */}
      <table className="w-full border-collapse text-sm md:table-fixed">
        <thead>
          <tr className="border-b border-border text-left font-num text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            <th className="w-8 py-2 pr-3 text-right font-semibold md:w-[4%]">
              <span aria-hidden>#</span>
              <span className="sr-only">Rank</span>
            </th>
            <th className="py-2 pr-3 font-semibold md:w-[22%]">Team</th>
            <th className="py-2 pr-3 text-right font-semibold whitespace-nowrap md:w-[11%]">
              Rating
              <InfoTip term="rating" />
            </th>
            <th className="py-2 text-right font-semibold whitespace-nowrap md:w-[13%] md:pr-6">
              <span className="md:hidden">7 days</span>
              <span className="hidden md:inline">Last 7 days</span>
            </th>
            <th className="hidden w-[13%] py-2 pr-3 font-semibold md:table-cell">This season</th>
            <th className="hidden w-[11%] py-2 pr-3 font-semibold md:table-cell">Record</th>
            <th className="hidden w-[16%] py-2 pr-3 font-semibold md:table-cell">Next game</th>
            <th className="hidden w-[10%] py-2 text-right font-semibold md:table-cell">
              Win chance
            </th>
          </tr>
        </thead>
        <tbody>
          {shown.map((t) => (
            <Row key={t.teamId} rated={t} span={span} zone={zone} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FilterGroup({
  label,
  names,
  selected,
  onSelect,
}: {
  label: string;
  names: string[];
  selected: string | null;
  onSelect: (name: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-col gap-1.5 md:flex-row md:items-center md:gap-2.5"
    >
      <span
        aria-hidden
        className="font-num text-xs font-semibold tracking-wider text-muted-foreground uppercase"
      >
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5 sm:gap-2">
        {names.map((name) => (
          <FilterButton key={name} active={selected === name} onClick={() => onSelect(name)}>
            {name}
          </FilterButton>
        ))}
      </div>
    </div>
  );
}

function FilterButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "rounded-full border px-2.5 py-1 text-sm transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:px-3",
        active
          ? "border-foreground bg-foreground text-background"
          : "border-border text-muted-foreground hover:border-muted-foreground hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Row({ rated: r, span, zone }: { rated: RatedTeam; span: number; zone: string }) {
  const t = team(r.teamId);
  const record = `${r.record.wins}-${r.record.losses}-${r.record.otLosses}`;
  const next = r.next && { ...fromSide(r.next, r.teamId), when: when(r.next, zone) };

  return (
    <tr className="border-b border-border last:border-b-0">
      <td className="py-2 pr-3 text-right align-baseline font-num text-muted-foreground tabular-nums">
        {r.rank}
      </td>
      <td className="py-2 pr-3 align-baseline">
        <TeamLink
          teamId={r.teamId}
          hover="stripe"
          className={cn("font-num text-base font-semibold whitespace-nowrap", STRIPE_HOVER_ROOM)}
        >
          <TeamStripe {...t.display} />
          {t.abbrev}
          <span className="ml-1.5 font-sans text-sm font-normal text-muted-foreground transition-colors duration-200 group-hover/team:text-foreground motion-reduce:transition-none">
            {t.name}
          </span>
        </TeamLink>
        <span className="block font-num text-xs text-muted-foreground tabular-nums md:hidden">
          {record}
        </span>
      </td>
      <td className="py-2 pr-3 text-right align-baseline font-num text-base font-semibold tabular-nums">
        {Math.round(r.rating)}
      </td>
      <td className="py-2 text-right align-baseline font-num tabular-nums md:pr-6">
        {r.change === null ? <None /> : signed(r.change)}
      </td>
      <td className="hidden py-1 pr-3 md:table-cell">
        <Sparkline values={r.trend} span={span} colors={t.display} />
      </td>
      <td className="hidden py-2 pr-3 align-baseline font-num whitespace-nowrap tabular-nums md:table-cell">
        {record}
      </td>
      <td className="hidden py-2 pr-3 align-baseline whitespace-nowrap md:table-cell">
        {next ? (
          <>
            <span className="text-muted-foreground">{next.place}</span>{" "}
            <TeamLink teamId={next.opponent.id} className="font-num font-semibold">
              {next.opponent.abbrev}
            </TeamLink>
            <span className="text-muted-foreground">, {next.when}</span>
          </>
        ) : (
          <None />
        )}
      </td>
      <td className="hidden py-2 text-right align-baseline font-num tabular-nums md:table-cell">
        {next && next.chance !== null ? `${next.chance}%` : <None />}
      </td>
    </tr>
  );
}

const None = () => <span className="text-muted-foreground">–</span>;

function signed(change: number): string {
  const points = Math.round(change);
  if (points === 0) return "0";
  return points > 0 ? `+${points}` : `−${-points}`;
}

function when(g: Game, zone: string): string {
  if (g.awaitingFinal) return "awaiting final";
  return isLive(g.state) ? "live now" : formatDay(g.startTimeUtc, zone);
}
