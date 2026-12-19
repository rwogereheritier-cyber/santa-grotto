interface Props {
  live: boolean;
  /** Show "Live" / "Reconnecting…" next to the dot (iPad). The TV shows only the dot. */
  withLabel?: boolean;
  className?: string;
}

export function StatusDot({ live, withLabel = false, className = "" }: Props) {
  const label = live ? "Live" : "Reconnecting…";
  return (
    <div
      role="status"
      aria-label={label}
      className={`flex items-center gap-2 text-xs font-medium text-muted ${className}`}
    >
      <span className={`h-2.5 w-2.5 rounded-full ${live ? "bg-holly" : "bg-fairy"}`} />
      {withLabel && <span>{label}</span>}
    </div>
  );
}
