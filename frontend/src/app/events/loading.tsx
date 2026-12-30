/*
 * Route-level loading UI shaped like the Events list.
 * It keeps a stable header, filter block and row skeleton while routing.
 * The same skeleton is used by client filter requests.
 */
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { EventsLoading } from "@/features/events/components/events-loading";

export default function Loading() {
  return <AppShell sidebar={<Sidebar active="events" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><EventsLoading /></div></AppShell>;
}