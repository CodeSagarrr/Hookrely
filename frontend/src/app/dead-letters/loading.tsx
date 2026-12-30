/*
 * Route loading placeholder for the dead-letter table.
 * It matches the card background and fixed row rhythm of the final list.
 * The AppShell stays visible around this skeleton.
 */
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";

export default function Loading() {
  return <AppShell sidebar={<Sidebar active="dead-letters" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><div className="h-10 w-48 animate-pulse rounded-md bg-muted" /><div className="grid gap-2 rounded-xl bg-card p-6">{Array.from({ length: 6 }, (_, index) => <div key={index} className="h-12 animate-pulse rounded-md bg-muted" />)}</div></div></AppShell>;
}