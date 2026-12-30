/*
 * Relative timestamp with the complete UTC value available as a tooltip.
 * Inputs are an ISO database timestamp and an explicit comparison time.
 * The component stays pure and easy to render in server components.
 */
export function RelativeTime({ value, now }: { value: string; now: number }) {
  const date = new Date(value);
  const minutes = Math.max(0, Math.floor((now - date.getTime()) / 60000));
  const label = minutes < 1 ? "just now" : minutes < 60 ? `${minutes} min ago` : `${Math.floor(minutes / 60)} hr ago`;
  return <time dateTime={date.toISOString()} title={date.toISOString()} className="text-xs text-muted-foreground">{label}</time>;
}
