"use client";

import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from "@/components/ui/popover";
import { DEFINITIONS, type DefinitionKey } from "@/lib/glossary";

export function InfoTip({ term }: { term: DefinitionKey }) {
  const d = DEFINITIONS[term];
  return (
    <Popover>
      <PopoverTrigger
        aria-label={d.question}
        className="ml-1.5 inline-grid size-4 place-items-center rounded-full border border-muted-foreground/60 align-[0.05em] font-sans text-[10px] leading-none font-bold text-muted-foreground transition-colors duration-200 hover:border-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-popup-open:border-foreground data-popup-open:text-foreground"
      >
        ?
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-1.5 p-3">
        <PopoverTitle className="font-heading text-base">{d.term}</PopoverTitle>
        <p className="text-sm leading-relaxed text-muted-foreground">{d.short}</p>
      </PopoverContent>
    </Popover>
  );
}
