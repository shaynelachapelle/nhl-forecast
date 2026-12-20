import type { Metadata } from "next";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import { SectionHeading } from "@/components/section-heading";
import { PastGames } from "@/components/team/past-games";
import { RatingChart } from "@/components/team/rating-chart";
import { CompactSchedule } from "@/components/tonight/schedule";
import { countCalled } from "@/lib/forecast";
import { getTeamIds, getTeamPage } from "@/lib/team";
import { TEAMS, team, themeVars } from "@/lib/teams";

// Cache Components rejects an empty list; CI builds against an empty database, so fall back to
// one known id (which renders the 404).
export async function generateStaticParams() {
  const ids = await getTeamIds();
  return (ids.length > 0 ? ids : [...TEAMS.keys()].slice(0, 1)).map((id) => ({ id: String(id) }));
}

export async function generateMetadata({ params }: PageProps<"/team/[id]">): Promise<Metadata> {
  const t = team(Number((await params).id));
  return { title: `${t.place} ${t.name} · NHL Forecast`.trim() };
}

function ordinal(n: number): string {
  const tens = n % 100;
  const suffix = tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${suffix}`;
}

export default async function TeamPage({ params }: PageProps<"/team/[id]">) {
  const { id } = await params;
  const teamId = Number(id);
  const data = /^\d+$/.test(id) ? await getTeamPage(teamId) : null;
  if (!data) notFound();

  const t = team(teamId);
  const { wins, losses, otLosses } = data.record;
  const { called, forecast } = countCalled(data.past);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-heading text-3xl font-semibold text-balance md:text-4xl">
            {t.place} {t.name}
          </h1>
          <p className="text-sm text-muted-foreground">
            {data.division && <>{data.division} Division · </>}
            <span className="font-num tabular-nums">
              {wins}-{losses}-{otLosses}
            </span>
            {data.rating && (
              <>
                {" "}
                · Rating{" "}
                <span className="font-num font-semibold text-foreground tabular-nums">
                  {Math.round(data.rating.value)}
                </span>
                , {ordinal(data.rating.rank)} of {data.rating.teams}
              </>
            )}
          </p>
        </div>
        <div
          className="h-1 rounded-full bg-(--team-light) dark:bg-(--team-dark)"
          style={themeVars("team", t.display) as CSSProperties}
          aria-hidden
        />
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <SectionHeading term="rating">Rating this season</SectionHeading>
            <RatingChart data={data.ratings} colors={t.display} />
          </section>
          <section className="flex flex-col gap-3">
            <SectionHeading>Past games</SectionHeading>
            <PastGames teamId={teamId} games={data.past} />
          </section>
        </div>

        <aside className="order-first flex flex-col gap-6 lg:order-none lg:border-l lg:border-border lg:pl-6">
          <section className="flex flex-col gap-1">
            <SectionHeading>Coming up</SectionHeading>
            {data.upcoming.length > 0 ? (
              <CompactSchedule games={data.upcoming} />
            ) : (
              <p className="py-2 text-sm text-muted-foreground">No games scheduled.</p>
            )}
          </section>
          {forecast > 0 && (
            <section className="flex flex-col gap-1 rounded-md border border-dashed border-border p-3 text-sm">
              <span className="font-semibold">How we&apos;ve done on {t.abbrev}</span>
              <span className="text-muted-foreground">
                Called{" "}
                <span className="font-num font-semibold text-foreground tabular-nums">
                  {called}
                </span>{" "}
                of <span className="font-num tabular-nums">{forecast}</span>{" "}
                {forecast === 1 ? "game" : "games"}.
              </span>
            </section>
          )}
        </aside>
      </div>
    </main>
  );
}
