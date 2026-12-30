/*
 * Event detail loading shell with a stable header and card placeholders.
 * It appears while the route segment is resolving.
 * The mock slow state is handled by the detail component.
 */
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { EventsLoading } from "@/features/events/components/events-loading";

export default function Loading() {
  return <AppShell sidebar={<Sidebar active="events" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><EventsLoading /></div></AppShell>;
}