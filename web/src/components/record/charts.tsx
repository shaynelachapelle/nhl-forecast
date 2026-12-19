"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { type ChartConfig, ChartContainer, ChartTooltip } from "@/components/ui/chart";
import { gameDateShort } from "@/lib/dates";
import type { TrackRecord } from "@/lib/record";

const COIN_FLIP_LOG_LOSS = Math.LN2;

const seasonConfig = {
  logLoss: { label: "Log loss", color: "var(--primary)" },
} satisfies ChartConfig;

function TooltipBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid gap-0.5 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
      {children}
    </div>
  );
}

export function SeasonChart({ data }: { data: TrackRecord["season"] }) {
  const values = data.map((d) => d.logLoss);
  const lo = Math.min(...values, COIN_FLIP_LOG_LOSS);
  const hi = Math.max(...values, COIN_FLIP_LOG_LOSS);
  const pad = Math.max(0.005, (hi - lo) * 0.15);
  return (
    <ChartContainer config={seasonConfig} className="aspect-auto h-60 w-full">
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
          domain={[lo - pad, hi + pad]}
          tickFormatter={(v: number) => v.toFixed(3)}
          tickLine={false}
          axisLine={false}
          width={44}
        />
        <ReferenceLine
          y={COIN_FLIP_LOG_LOSS}
          stroke="var(--muted-foreground)"
          strokeDasharray="4 4"
          label={{
            value: "coin flip",
            position: "insideTopRight",
            fill: "var(--muted-foreground)",
            fontSize: 11,
          }}
        />
        <ChartTooltip
          cursor={false}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as TrackRecord["season"][number] | undefined;
            if (!active || !p) return null;
            return (
              <TooltipBox>
                <span className="font-medium">{gameDateShort(p.date)}</span>
                <span className="text-muted-foreground">
                  Log loss <span className="font-num text-foreground tabular-nums">{p.logLoss.toFixed(3)}</span>{" "}
                  after {p.games} games
                </span>
              </TooltipBox>
            );
          }}
        />
        <Line
          dataKey="logLoss"
          type="monotone"
          stroke="var(--color-logLoss)"
          strokeWidth={2}
          dot={false}
          isAnimationActive={false}
        />
      </LineChart>
    </ChartContainer>
  );
}

const calibrationConfig = {
  actual: { label: "Favorite won", color: "var(--primary)" },
} satisfies ChartConfig;

export function CalibrationChart({ data }: { data: TrackRecord["calibration"] }) {
  const points = data.map((d) => ({ ...d, x: d.predicted * 100, y: d.actual * 100 }));
  return (
    <ChartContainer config={calibrationConfig} className="aspect-auto h-60 w-full">
      <ScatterChart margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid />
        <XAxis
          type="number"
          dataKey="x"
          domain={[45, 85]}
          ticks={[50, 60, 70, 80]}
          tickFormatter={(v: number) => `${v}%`}
          tickLine={false}
          axisLine={false}
          name="We said"
        />
        <YAxis
          type="number"
          dataKey="y"
          domain={[20, 100]}
          ticks={[20, 40, 60, 80, 100]}
          tickFormatter={(v: number) => `${v}%`}
          tickLine={false}
          axisLine={false}
          width={44}
          name="Favorite won"
        />
        <ZAxis type="number" dataKey="games" range={[40, 320]} />
        <ReferenceLine
          segment={[
            { x: 45, y: 45 },
            { x: 85, y: 85 },
          ]}
          stroke="var(--muted-foreground)"
          strokeDasharray="4 4"
          ifOverflow="hidden"
        />
        <ChartTooltip
          cursor={false}
          content={({ active, payload }) => {
            const p = payload?.[0]?.payload as (typeof points)[number] | undefined;
            if (!active || !p) return null;
            return (
              <TooltipBox>
                <span className="font-medium">Favorites at {p.label}</span>
                <span className="text-muted-foreground">
                  We said <span className="font-num text-foreground tabular-nums">{Math.round(p.x)}%</span>, they
                  won <span className="font-num text-foreground tabular-nums">{Math.round(p.y)}%</span>
                </span>
                <span className="text-muted-foreground">{p.games} games</span>
              </TooltipBox>
            );
          }}
        />
        <Scatter data={points} fill="var(--color-actual)" isAnimationActive={false} />
      </ScatterChart>
    </ChartContainer>
  );
}
