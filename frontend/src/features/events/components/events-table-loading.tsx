/*
 * Table-only loading state used while an Events mock request is pending.
 * It mirrors the five event columns and fixed row height.
 * The route-level loading shell adds its title and filter skeleton separately.
 */
import { DataTableShell } from "@/components/shared/data-table-shell";

export function EventsTableLoading() {
  return <DataTableShell label="Loading events"><div className="grid gap-3 p-6"><p role="status" className="text-xs text-muted-foreground">Loading events</p>{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />)}</div></DataTableShell>;
}