"use client";

import type { CSSProperties } from "react";
import { CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";
import { TooltipBox } from "@/components/chart-tooltip";
import { type ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { gameDateShort } from "@/lib/dates";
import type { TeamPage } from "@/lib/team";
import { type ThemeColors, themeVars } from "@/lib/teams";

const LEAGUE_AVERAGE = 1500;

const config = { rating: { label: "Rating" } } satisfies ChartConfig;

export function RatingChart({ data, colors }: { data: TeamPage["ratings"]; colors: ThemeColors }) {
  if (data.length < 2) {
    return (
      <p className="flex h-60 items-center justify-center rounded-md border border-dashed border-border px-6 text-center text-sm text-muted-foreground">
        The chart appears after the team&apos;s first two games.
      </p>
    );
  }
  const values = data.map((d) => d.rating);
  const lo = Math.min(...values, LEAGUE_AVERAGE);
  const hi = Math.max(...values, LEAGUE_AVERAGE);
  const step = hi - lo > 150 ? 50 : 25;
  const min = Math.floor((lo - 5) / step) * step;
  const max = Math.ceil((hi + 5) / step) * step;
  const ticks = Array.from({ length: (max - min) / step + 1 }, (_, i) => min + i * step);

  // The site's dark mode follows a media query, so the line color comes from CSS variables
  // rather than the chart config's class-based themes.
  return (
    <div
      className="[--color-rating:var(--team-light)] dark:[--color-rating:var(--team-dark)]"
      style={themeVars("team", colors) as CSSProperties}
    >
      <ChartContainer config={config} className="aspect-auto h-60 w-full">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickFormatter={gameDateShort}
            tickLine={false}
            axisLine={false}
            minTickGap={32}
          />
          <YAxis
            domain={[min, max]}
            ticks={ticks}
            tickLine={false}
            axisLine={false}
            width={44}
          />
          <ReferenceLine
            y={LEAGUE_AVERAGE}
            stroke="var(--muted-foreground)"
            strokeDasharray="4 4"
            label={{
              value: "league average",
              position: "insideTopRight",
              fill: "var(--muted-foreground)",
              fontSize: 11,
            }}
          />
          <ChartTooltip
            cursor={false}
            content={({ active, payload }) => {
              const p = payload?.[0]?.payload as TeamPage["ratings"][number] | undefined;
              if (!active || !p) return null;
              return (
                <TooltipBox>
                  <span className="font-medium">{gameDateShort(p.date)}</span>
                  <span className="text-muted-foreground">
                    Rating{" "}
                    <span className="font-num text-foreground tabular-nums">
                      {Math.round(p.rating)}
                    </span>
                  </span>
                </TooltipBox>
              );
            }}
          />
          <Line
            dataKey="rating"
            type="monotone"
            stroke="var(--color-rating)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ChartContainer>
    </div>
  );
}
