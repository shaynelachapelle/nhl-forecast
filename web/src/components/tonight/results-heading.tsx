"use client";

import { useSyncExternalStore } from "react";
import { gameDateWeekday } from "@/lib/dates";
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
  return <>{gameDateWeekday(date)}&apos;s results</>;
}
