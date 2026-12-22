import type { Game } from "@/lib/data";
import { type Team, team } from "@/lib/teams";

export type Split = { home: number; away: number };

// Whole percents that always add up to 100.
export function split(pHomeWin: number): Split {
  const home = Math.round(pHomeWin * 100);
  return { home, away: 100 - home };
}

// A game as one of its teams sees it; the chance is that team's own, whichever side is favored.
export function fromSide(
  g: Game,
  teamId: number,
): { atHome: boolean; place: "vs" | "at"; opponent: Team; chance: number | null } {
  const atHome = g.homeTeamId === teamId;
  return {
    atHome,
    place: atHome ? "vs" : "at",
    opponent: atHome ? team(g.awayTeamId, g.awayAbbrev) : team(g.homeTeamId, g.homeAbbrev),
    chance: g.pHomeWin === null ? null : split(g.pHomeWin)[atHome ? "home" : "away"],
  };
}

// Bands are tuned to hockey, where most games sit between 40% and 65%.
export function band(favoritePercent: number): "Toss-up" | "Lean" | "Favored" | "Strong" {
  if (favoritePercent < 55) return "Toss-up";
  if (favoritePercent < 60) return "Lean";
  if (favoritePercent < 68) return "Favored";
  return "Strong";
}

// The team the forecast favors (home on an exact 50–50) and its percent.
export function favorite(s: Split): { side: "home" | "away"; percent: number } {
  return s.home >= s.away ? { side: "home", percent: s.home } : { side: "away", percent: s.away };
}

export function label(s: Split, homeAbbrev: string, awayAbbrev: string): string {
  const fav = favorite(s);
  const b = band(fav.percent);
  return b === "Toss-up" ? b : `${b} ${fav.side === "home" ? homeAbbrev : awayAbbrev}`;
}

// "OT" or "SO" for games decided after regulation, otherwise empty.
export function finalSuffix(lastPeriodType: string | null): string {
  return lastPeriodType === "OT" || lastPeriodType === "SO" ? lastPeriodType : "";
}

export function isFinal(state: string): boolean {
  return state === "OFF" || state === "FINAL";
}

export function isLive(state: string): boolean {
  return state === "LIVE" || state === "CRIT";
}

// The pick is whichever team the forecast gave at least 50%.
export function calledIt(pHomeWin: number, homeScore: number, awayScore: number): boolean {
  return pHomeWin >= 0.5 === homeScore > awayScore;
}

type Finished = { pHomeWin: number | null; homeScore: number | null; awayScore: number | null };

// Among finished games, how many had a forecast and how many of those it called.
export function countCalled(games: Finished[]): { called: number; forecast: number } {
  let called = 0;
  let forecast = 0;
  for (const g of games) {
    if (g.pHomeWin === null) continue;
    forecast += 1;
    if (calledIt(g.pHomeWin, g.homeScore ?? 0, g.awayScore ?? 0)) called += 1;
  }
  return { called, forecast };
}
