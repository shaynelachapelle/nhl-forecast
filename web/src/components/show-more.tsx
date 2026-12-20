import { useState } from "react";
import { Button } from "@/components/ui/button";

// Rows drawn at a time in long game tables; a full season is ~1,300 games, one team's 82.
const PAGE = 25;

export function usePaged<T>(items: T[]) {
  const [visible, setVisible] = useState(PAGE);
  return {
    shown: items.slice(0, visible),
    more: { visible, total: items.length, onMore: () => setVisible((v) => v + PAGE) },
    reset: () => setVisible(PAGE),
  };
}

export function ShowMore({
  visible,
  total,
  onMore,
}: {
  visible: number;
  total: number;
  onMore: () => void;
}) {
  if (total <= visible) return null;
  return (
    <div className="flex flex-col items-center gap-2 pt-1">
      <Button variant="outline" size="lg" onClick={onMore}>
        Show {Math.min(PAGE, total - visible)} more
      </Button>
      <p className="text-xs text-muted-foreground">
        Showing <span className="font-num tabular-nums">{visible}</span> of{" "}
        <span className="font-num tabular-nums">{total}</span> games
      </p>
    </div>
  );
}
