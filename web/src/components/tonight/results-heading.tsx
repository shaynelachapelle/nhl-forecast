"use client";

import { useSyncExternalStore } from "react";
import { dayKey, useTimeZone } from "@/lib/use-time-zone";

const subscribe = () => () => {};

// "Today's results" when the latest results are from the viewer's today, otherwise that
// day's name. The server can't know the viewer's date, so it renders the day name first.
export function ResultsHeading({ date }: { date: string | null }) {
  const zone = useTimeZone();
  const today = useSyncExternalStore(
    subscribe,
    () => dayKey(new Date().toISOString(), zone),
    () => null,
  );

  if (!date) return <>Latest results</>;
  if (date === today) return <>Today&apos;s results</>;
  const weekday = new Intl.DateTimeFormat("en-US", { weekday: "long", timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );
  return <>{weekday}&apos;s results</>;
}
