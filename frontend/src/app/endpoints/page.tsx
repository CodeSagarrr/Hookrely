/*
 * Endpoints route composition root using the shared dashboard shell.
 * Create and list states live in the endpoints feature components.
 * The shell remains visible while query-dependent UI loads.
 */
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { EndpointsList } from "@/features/endpoints/components/endpoints-list";

export default function EndpointsPage() {
  return <AppShell sidebar={<Sidebar active="endpoints" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}><EndpointsList /></Suspense></div></AppShell>;
}