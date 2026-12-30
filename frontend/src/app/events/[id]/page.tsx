/*
 * Event detail route with the shared sidebar and focused content layout.
 * The detail component reads the event ID and mock switch from the URL.
 * Route loading is handled by the sibling loading component.
 */
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { EventsLoading } from "@/features/events/components/events-loading";
import { EventDetailViewPage } from "@/features/events/components/event-detail-view";

export default async function EventPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <AppShell sidebar={<Sidebar active="events" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><Suspense fallback={<EventsLoading />}><EventDetailViewPage id={id} /></Suspense></div></AppShell>;
}