import Link from "next/link";
import { Results } from "@/components/tonight/results";
import { ResultsHeading } from "@/components/tonight/results-heading";
import { Schedule } from "@/components/tonight/schedule";
import { UpdatedAt } from "@/components/tonight/updated-at";
import { getTonight } from "@/lib/data";

export default async function Home() {
  const { upcoming, results, resultsDate, updatedAt, stale, record } = await getTonight();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-1">
        <p className="font-num text-sm font-semibold tracking-wider text-muted-foreground uppercase">
          NHL Forecast
        </p>
        <h1 className="font-heading text-3xl font-semibold text-balance md:text-4xl">
          Who wins tonight
        </h1>
        <p className="text-sm text-muted-foreground">
          {updatedAt ? (
            <>
              Updated <UpdatedAt iso={updatedAt} />
            </>
          ) : (
            "Not updated yet"
          )}
        </p>
      </header>

      {stale && (
        <p
          role="status"
          className="rounded-md border border-border bg-card px-4 py-3 text-sm text-card-foreground"
        >
          Forecasts may be out of date: the last update was more than a day ago.
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <Schedule games={upcoming} />
        <aside className="flex flex-col gap-6 lg:border-l lg:border-border lg:pl-6">
          <section className="flex flex-col gap-2">
            <h2 className="border-b border-border pb-1 font-num text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              <ResultsHeading date={resultsDate} />
            </h2>
            <Results games={results} />
          </section>
          {record.games > 0 && (
            <Link
              href="/record"
              className="group/record flex flex-col gap-1 rounded-md border border-dashed border-border p-3 text-sm transition-colors duration-300 ease-out hover:border-primary focus-visible:border-primary motion-reduce:transition-none"
            >
              <span className="font-semibold">Season so far</span>
              <span className="text-muted-foreground">
                Picked the winner in{" "}
                <span className="font-num font-semibold text-foreground tabular-nums">
                  {Math.round((100 * record.correct) / record.games)}%
                </span>{" "}
                of {record.games} games.
              </span>
              <span className="font-medium text-primary underline decoration-transparent underline-offset-4 transition-[text-decoration-color] duration-300 ease-out group-hover/record:decoration-primary/60 group-focus-visible/record:decoration-primary/60 motion-reduce:transition-none">
                See the full track record
                <span
                  className="ml-1 inline-block transition-transform duration-300 ease-out group-hover/record:translate-x-0.5 group-focus-visible/record:translate-x-0.5 motion-reduce:transition-none"
                  aria-hidden
                >
                  →
                </span>
              </span>
            </Link>
          )}
        </aside>
      </div>
    </main>
  );
}
