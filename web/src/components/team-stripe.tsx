import type { CSSProperties } from "react";
import { type ThemeColors, themeVars } from "@/lib/teams";

// The stripe widens 3px on hover (w-1 to 7px), pushing the name over.
export function TeamStripe(colors: ThemeColors) {
  return (
    <i
      className="mr-1.5 inline-block h-[0.95em] w-1 rounded-[1px] bg-(--stripe-light) align-[-0.1em] transition-[width] duration-200 ease-out group-hover/team:w-[7px] group-focus-visible/team:w-[7px] motion-reduce:transition-none dark:bg-(--stripe-dark)"
      style={themeVars("stripe", colors) as CSSProperties}
      aria-hidden
    />
  );
}

// For the stripe's link in a table: 3px of padding that gives way as the stripe grows, so the
// cell keeps its width and the columns don't reflow.
export const STRIPE_HOVER_ROOM =
  "pr-[3px] transition-[padding] duration-200 ease-out hover:pr-0 focus-visible:pr-0 motion-reduce:transition-none";
