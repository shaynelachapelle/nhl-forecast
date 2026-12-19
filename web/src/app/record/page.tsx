import type { Metadata } from "next";
import { InfoTip } from "@/components/info-tip";
import { CalibrationChart, SeasonChart } from "@/components/record/charts";
import { GamesTable } from "@/components/record/games-table";
import { SectionHeading } from "@/components/section-heading";
import { gameDateShort } from "@/lib/dates";
import { DEFINITIONS, type DefinitionKey } from "@/lib/glossary";
import { getTrackRecord } from "@/lib/record";

export const metadata: Metadata = { title: "Track record · NHL Forecast" };

// Calibration bins are too noisy to read with fewer games than this.
const CALIBRATION_MIN_GAMES = 300;

export default async function RecordPage() {
  const { games, summary, season, calibration } = await getTrackRecord();
  const scored = games.length;

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold text-balance md:text-4xl">
          How the forecasts are doing
        </h1>
        <p className="text-sm text-muted-foreground">
          {summary
            ? `${scored} games scored since ${gameDateShort(games[scored - 1].gameDate)}`
            : "No games scored yet"}
        </p>
      </header>

      {summary && (
        <>
          <dl className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            <Stat term="accuracy" value={`${((100 * summary.correct) / scored).toFixed(1)}%`} />
            <Stat term="logLoss" value={summary.logLoss.toFixed(3)} />
            <Stat term="brier" value={summary.brier.toFixed(3)} />
          </dl>

          <div className="grid gap-8 lg:grid-cols-2">
            <section className="flex flex-col gap-3">
              <SectionHeading term="season">Log loss over the season</SectionHeading>
              <SeasonChart data={season} />
            </section>
            <section className="flex flex-col gap-3">
              <SectionHeading term="calibration">When we say X%, does it happen?</SectionHeading>
              {scored >= CALIBRATION_MIN_GAMES ? (
                <CalibrationChart data={calibration} />
              ) : (
                <p className="flex h-60 items-center justify-center rounded-md border border-dashed border-border px-6 text-center text-sm text-muted-foreground">
                  This chart appears after {CALIBRATION_MIN_GAMES} scored games; before that it&apos;s
                  mostly noise. {CALIBRATION_MIN_GAMES - scored} to go.
                </p>
              )}
            </section>
          </div>

          <section className="flex flex-col gap-3">
            <SectionHeading>Every scored game</SectionHeading>
            <GamesTable games={games} />
          </section>
        </>
      )}
    </main>
  );
}

function Stat({ term, value }: { term: DefinitionKey; value: string }) {
  return (
    <div className="flex flex-col gap-1 border-t-2 border-foreground pt-2">
      <dd className="order-2 font-num text-4xl font-bold tabular-nums">{value}</dd>
      <dt className="order-1 text-sm text-muted-foreground">
        {DEFINITIONS[term].term}
        <InfoTip term={term} />
      </dt>
    </div>
  );
}
