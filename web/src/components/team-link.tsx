import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Team pages are keyed by NHL team id, since abbreviations repeat over time (UTA is 59 and 68).
export function teamHref(teamId: number): string {
  return `/team/${teamId}`;
}

// "stripe": the team stripe widens and the nickname darkens (rows with a TeamStripe).
// "underline": a faint underline fades in (plain abbreviations).
export function TeamLink({
  teamId,
  hover = "underline",
  className,
  children,
}: {
  teamId: number;
  hover?: "stripe" | "underline";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={teamHref(teamId)}
      className={cn(
        "group/team rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        hover === "underline" &&
          "underline decoration-transparent decoration-1 underline-offset-4 transition-[text-decoration-color] duration-200 hover:decoration-muted-foreground/70 motion-reduce:transition-none",
        className,
      )}
    >
      {children}
    </Link>
  );
}
