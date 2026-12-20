import type { ReactNode } from "react";

export function TooltipBox({ children }: { children: ReactNode }) {
  return (
    <div className="grid gap-0.5 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-md">
      {children}
    </div>
  );
}
