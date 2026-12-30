/*
 * Text status pill with a matching color token and visible dot marker.
 * The label is required so color is never the only status signal.
 * Used by delivery and endpoint views.
 */
type Status = "Queued" | "Retrying" | "Sending" | "Delivered" | "Failed" | "Active" | "Disabled";

const styles: Record<Status, string> = {
  Queued: "bg-neutral-soft text-neutral", Retrying: "bg-warning-soft text-warning",
  Sending: "bg-info-soft text-info", Delivered: "bg-success-soft text-success",
  Failed: "bg-danger-soft text-danger", Active: "bg-success-soft text-success",
  Disabled: "bg-neutral-soft text-neutral",
};

export function StatusBadge({ label }: { label: Status }) {
  return <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[label]}`}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{label}</span>;
}
