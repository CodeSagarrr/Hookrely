/*
 * Events route skeleton shaped like the final list page.
 * It keeps a stable title, filter block and table while routing.
 * Client mock requests reuse its table-only child skeleton.
 */
import { PageHeader } from "@/components/shared/page-header";
import { EventsTableLoading } from "./events-table-loading";

export function EventsLoading() {
  return <section className="grid gap-6"><PageHeader title="Events" description="Recent events sent to your endpoints." /><div className="h-16 animate-pulse rounded-xl bg-card" /><EventsTableLoading /></section>;
}