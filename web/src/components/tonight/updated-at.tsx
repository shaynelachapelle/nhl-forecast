"use client";

import { formatTime, useTimeZone, zoneName } from "@/lib/use-time-zone";

export function UpdatedAt({ iso }: { iso: string }) {
  const zone = useTimeZone();
  const day = new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: zone,
  }).format(new Date(iso));
  return (
    <time dateTime={iso}>
      {day}, {formatTime(iso, zone)} {zoneName(iso, zone)}
    </time>
  );
}
