/*
 * Events route composition root with the shared dashboard shell.
 * It wraps the interactive list in a skeleton fallback for route loading.
 * Query-controlled mock and filter states are rendered by EventsList.
 */
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { EventsList } from "@/features/events/components/events-list";
import { EventsLoading } from "@/features/events/components/events-loading";

export default function EventsPage() {
  return <AppShell sidebar={<Sidebar active="events" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><Suspense fallback={<EventsLoading />}><EventsList /></Suspense></div></AppShell>;
}