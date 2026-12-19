import type { ReactNode } from "react";
import { InfoTip } from "@/components/info-tip";
import type { DefinitionKey } from "@/lib/glossary";

export function SectionHeading({ children, term }: { children: ReactNode; term?: DefinitionKey }) {
  return (
    <h2 className="border-b border-border pb-1 font-num text-xs font-semibold tracking-wider text-muted-foreground uppercase">
      {children}
      {term && <InfoTip term={term} />}
    </h2>
  );
}
