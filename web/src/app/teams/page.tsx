import type { Metadata } from "next";
import { RatingsTable } from "@/components/teams/ratings-table";
import { gameDateShort } from "@/lib/dates";
import { getTeamRatings } from "@/lib/team";

export const metadata: Metadata = { title: "Team ratings · NHL Forecast" };

export default async function TeamsPage() {
  const { teams, through } = await getTeamRatings();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 md:py-12">
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold text-balance md:text-4xl">
          Team ratings
        </h1>
        <p className="text-sm text-muted-foreground">
          {through
            ? `After games through ${gameDateShort(through)}`
            : "No games played yet this season"}
        </p>
      </header>
      {teams.length > 0 && <RatingsTable teams={teams} />}
    </main>
  );
}
