/*
 * Events table with fixed-height rows and safe truncation for long text.
 * Endpoint URLs and event types keep their full values in native tooltips.
 * Row activation is available to mouse and keyboard users.
 */
import { DataTableShell } from "@/components/shared/data-table-shell";
import { RelativeTime } from "@/components/shared/relative-time";
import { StatusBadge } from "@/components/shared/status-badge";
import type { EventListItem } from "../types";

export function EventsTable({ items, onOpen }: { items: EventListItem[]; onOpen: (id: string) => void }) {
  return <DataTableShell label="Events"><table className="w-full table-fixed text-left text-sm">
    <thead><tr className="h-10 border-b border-border text-muted-foreground"><th className="w-1/4 px-6 font-normal">Event type</th><th className="w-1/3 px-3 font-normal">Endpoint URL</th><th className="w-1/6 px-3 font-normal">Status</th><th className="w-1/12 px-3 text-right font-normal">Attempts</th><th className="w-1/6 px-6 text-right font-normal">Created</th></tr></thead>
    <tbody>{items.map((item) => <tr key={item.id} role="link" tabIndex={0} aria-label={`Open event ${item.event_type}`} onClick={() => onOpen(item.id)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(item.id); } }} className="h-12 cursor-pointer border-b border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring">
      <td className="truncate px-6" title={item.event_type}>{item.event_type}</td><td className="truncate px-3 font-mono text-xs" title={item.endpoint_url}>{item.endpoint_url}</td><td className="px-3"><StatusBadge label={item.status_label} /></td><td className="px-3 text-right tabular-nums">{item.attempt_count}</td><td className="px-6 text-right"><RelativeTime value={item.created_at} now={Date.parse("2026-12-29T12:00:00.000Z")} /></td>
    </tr>)}</tbody>
  </table></DataTableShell>;
}