import type { CSSProperties } from "react";
import type { Split } from "@/lib/forecast";
import type { ThemeColors } from "@/lib/teams";
import { cn } from "@/lib/utils";

type Colors = { home: ThemeColors; away: ThemeColors };

export function teamColorVars(colors: Colors): CSSProperties {
  return {
    "--home-light": colors.home.light,
    "--home-dark": colors.home.dark,
    "--away-light": colors.away.light,
    "--away-dark": colors.away.dark,
  } as CSSProperties;
}

// Away on the left, home on the right, split at the real proportion; the favorite's side
// is solid and the underdog's a tint of its own color. The tick marks 50%.
// Nudged down 2px: the row centers line boxes, but digits and capitals sit low in theirs.
export function ProbabilityBar({ split, colors }: { split: Split | null; colors: Colors }) {
  if (!split) {
    return (
      <div
        className="h-2.5 translate-y-0.5 rounded-sm bg-[repeating-linear-gradient(90deg,var(--muted)_0_6px,transparent_6px_10px)]"
        aria-hidden
      />
    );
  }
  const homeFavored = split.home >= split.away;
  return (
    <div
      className="relative flex h-2.5 translate-y-0.5 gap-0.5"
      style={teamColorVars(colors)}
      role="img"
      aria-label={`Away ${split.away}%, home ${split.home}%`}
    >
      <i
        className={cn(
          "block rounded-sm bg-(--away-light) dark:bg-(--away-dark)",
          homeFavored && "opacity-40",
        )}
        style={{ flex: split.away }}
      />
      <i
        className={cn(
          "block rounded-sm bg-(--home-light) dark:bg-(--home-dark)",
          !homeFavored && "opacity-40",
        )}
        style={{ flex: split.home }}
      />
      <span className="absolute -inset-y-1 left-1/2 w-px -translate-x-1/2 bg-foreground/70" />
    </div>
  );
}

export function TeamStripe({ light, dark }: ThemeColors) {
  return (
    <i
      className="mr-1.5 inline-block h-[0.95em] w-1 rounded-[1px] bg-(--stripe-light) align-[-0.1em] transition-[width] duration-200 ease-out group-hover/team:w-[7px] group-focus-visible/team:w-[7px] motion-reduce:transition-none dark:bg-(--stripe-dark)"
      style={{ "--stripe-light": light, "--stripe-dark": dark } as CSSProperties}
      aria-hidden
    />
  );
}
