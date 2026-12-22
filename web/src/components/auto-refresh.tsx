"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const INTERVAL_MS = 60_000;
const REBUILD_MS = 2_000;

// Re-fetches the page about every minute while it's visible, and on return if a minute has passed.
export function AutoRefresh() {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();

    async function refresh() {
      if (document.visibilityState !== "visible" || Date.now() - last < INTERVAL_MS) return;
      last = Date.now();
      try {
        // Probe first: if router.refresh() can't reach the site, Next navigates to a browser error
        // page. The probe also makes the server rebuild an old copy, so give that time to finish.
        const probe = await fetch(window.location.pathname, { method: "HEAD", cache: "no-store" });
        if (!probe.ok) return;
        await new Promise((resolve) => setTimeout(resolve, REBUILD_MS));
        if (navigator.onLine) router.refresh();
      } catch {
        last = 0;
      }
    }

    // Checked more often than it refreshes, so an unreachable site is retried soon.
    const timer = setInterval(refresh, INTERVAL_MS / 6);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  return null;
}
