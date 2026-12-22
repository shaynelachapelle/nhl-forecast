"use client";

import { formatDay, formatTime, useTimeZone, zoneName } from "@/lib/use-time-zone";

export function UpdatedAt({ iso }: { iso: string }) {
  const zone = useTimeZone();
  return (
    <time dateTime={iso}>
      {formatDay(iso, zone)}, {formatTime(iso, zone)} {zoneName(iso, zone)}
    </time>
  );
}
