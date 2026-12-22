import type { CSSProperties } from "react";
import { type ThemeColors, themeVars } from "@/lib/teams";

const WIDTH = 80;
const HEIGHT = 24;
const PAD = 2;

export const ratingRange = (values: number[]): number =>
  values.length > 0 ? Math.max(...values) - Math.min(...values) : 0;

// `span` is the rating range the full height covers. Every row uses the same one, so a steeper
// line always means a bigger change; each line is centered on its own range.
export function Sparkline({
  values,
  span,
  colors,
}: {
  values: number[];
  span: number;
  colors: ThemeColors;
}) {
  if (values.length < 2) return null;
  const middle = (Math.max(...values) + Math.min(...values)) / 2;
  const xStep = (WIDTH - 2 * PAD) / (values.length - 1);
  const yScale = (HEIGHT - 2 * PAD) / Math.max(span, 1);
  const points = values
    .map(
      (v, i) =>
        `${(PAD + i * xStep).toFixed(1)},${(HEIGHT / 2 - (v - middle) * yScale).toFixed(1)}`,
    )
    .join(" ");
  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      width={WIDTH}
      height={HEIGHT}
      className="block stroke-(--spark-light) dark:stroke-(--spark-dark)"
      style={themeVars("spark", colors) as CSSProperties}
      aria-hidden
    >
      <polyline
        points={points}
        fill="none"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
