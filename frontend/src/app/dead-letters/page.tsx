/*
 * Dead-letter route composition root using the shared dashboard shell.
 * The feature list owns mock states and replay confirmation behavior.
 * A Suspense fallback keeps the navigation shell available immediately.
 */
import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { DeadLettersList } from "@/features/dead-letters/components/dead-letters-list";

export default function DeadLettersPage() {
  return <AppShell sidebar={<Sidebar active="dead-letters" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}><DeadLettersList /></Suspense></div></AppShell>;
}