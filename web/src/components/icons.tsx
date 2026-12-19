// Shape and weight tell these apart, not color: a filled check and an outlined cross.

export function CallMark({ called, className = "" }: { called: boolean; className?: string }) {
  return called ? (
    <CalledItIcon className={`size-4 text-foreground ${className}`} />
  ) : (
    <MissedIcon className={`size-4 text-muted-foreground ${className}`} />
  );
}

export function CalledItIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} role="img" aria-label="Called it">
      <circle cx="8" cy="8" r="7.25" fill="currentColor" />
      <path
        d="M4.8 8.3l2.1 2.1 4.3-4.6"
        fill="none"
        className="stroke-background"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MissedIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className} role="img" aria-label="Missed">
      <circle cx="8" cy="8" r="6.75" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5.7 5.7l4.6 4.6M10.3 5.7l-4.6 4.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}
