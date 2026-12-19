export type Split = { home: number; away: number };

// Whole percents that always add up to 100.
export function split(pHomeWin: number): Split {
  const home = Math.round(pHomeWin * 100);
  return { home, away: 100 - home };
}

// Bands are tuned to hockey, where most games sit between 40% and 65%.
export function band(favoritePercent: number): "Toss-up" | "Lean" | "Favored" | "Strong" {
  if (favoritePercent < 55) return "Toss-up";
  if (favoritePercent < 60) return "Lean";
  if (favoritePercent < 68) return "Favored";
  return "Strong";
}

export function label(s: Split, homeAbbrev: string, awayAbbrev: string): string {
  const homeFavored = s.home >= s.away;
  const b = band(homeFavored ? s.home : s.away);
  return b === "Toss-up" ? b : `${b} ${homeFavored ? homeAbbrev : awayAbbrev}`;
}

export function isLive(state: string): boolean {
  return state === "LIVE" || state === "CRIT";
}

// The pick is whichever team the forecast gave at least 50%.
export function calledIt(pHomeWin: number, homeScore: number, awayScore: number): boolean {
  return pHomeWin >= 0.5 === homeScore > awayScore;
}
