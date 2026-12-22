"use client";

import { CalendarDays, ChartLine, ListOrdered, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// Only pages that exist get a link; About is added when it ships.
// `section` is the path prefix that marks an item current, when it isn't the href itself.
const ITEMS: { href: string; label: string; icon: LucideIcon; section?: string }[] = [
  { href: "/", label: "Games", icon: CalendarDays },
  { href: "/record", label: "Track record", icon: ChartLine },
  { href: "/teams", label: "Teams", icon: ListOrdered, section: "/team" },
];

function isCurrent(pathname: string, { href, section = href }: (typeof ITEMS)[number]): boolean {
  return href === "/" ? pathname === "/" : pathname.startsWith(section);
}

export function SiteHeader() {
  const pathname = usePathname();
  return (
    <header className="border-b border-border">
      <nav
        aria-label="Main"
        className="mx-auto flex w-full max-w-6xl items-center gap-6 px-4 py-3"
      >
        <Link href="/" className="font-heading text-lg font-semibold">
          NHL Forecast
        </Link>
        <ul className="hidden items-center gap-5 text-sm md:flex">
          {ITEMS.map((item) => {
            const current = isCurrent(pathname, item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "underline-offset-[6px] transition-colors duration-200",
                    current
                      ? "font-semibold text-foreground underline decoration-2"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}

export function SiteTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid auto-cols-fr grid-flow-col">
        {ITEMS.map((item) => {
          const current = isCurrent(pathname, item);
          const Icon = item.icon;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 py-2 text-xs",
                  current ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
