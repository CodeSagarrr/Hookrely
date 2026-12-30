/*
 * Interactive showcase of shared components and their review states.
 * It presents status variants and loading, empty, error and data examples.
 * The server route owns the production environment guard.
 */
"use client";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { StatusBadge } from "@/components/shared/status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SecretRevealDialog } from "@/components/shared/secret-reveal-dialog";
import { CopyButton } from "@/components/shared/copy-button";
import { RelativeTime } from "@/components/shared/relative-time";
import { JsonViewerLazy } from "@/components/shared/json-viewer-lazy";
import { FilterBar } from "@/components/shared/filter-bar";
import { FormField } from "@/components/shared/form-field";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { ToastShowcase } from "@/components/shared/toast-showcase";

function Tile({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-xl bg-card p-6 ${className}`}><h2 className="mb-3 text-base font-medium">{title}</h2>{children}</section>;
}
function TableState({ label, children }: { label: string; children: React.ReactNode }) {
  return <DataTableShell label={`${label} table`}><div className="p-3"><p className="mb-2 text-xs text-muted-foreground">{label}</p>{children}</div></DataTableShell>;
}

export function UiGallery() {
  return <AppShell sidebar={<Sidebar active="events" />}><div className="mx-auto grid max-w-7xl gap-4 p-6"><PageHeader title="UI components" description="Shared dashboard components and their review states." actions={<Button variant="secondary">Secondary action</Button>} /><div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
    <Tile title="Status badges"><div className="flex flex-wrap gap-2">{(["Queued", "Retrying", "Sending", "Delivered", "Failed", "Active", "Disabled"] as const).map((label) => <StatusBadge key={label} label={label} />)}</div></Tile>
    <Tile title="Empty and error states" className="xl:col-span-2"><div className="grid grid-cols-2 gap-3"><EmptyState title="No events" description="Send an event to see deliveries here." action={<Button size="sm" variant="secondary">Add endpoint</Button>} /><ErrorState title="Could not load" description="Check your connection and try again." action={<Button size="sm" variant="secondary">Retry</Button>} /></div></Tile>
    <Tile title="Dialogs" className="xl:col-span-2"><div className="grid gap-3 md:grid-cols-2"><ConfirmDialog open title="Replay event?" description="A new delivery attempt will be queued." onCancel={() => undefined} onConfirm={() => undefined} /><SecretRevealDialog open secret="whsec_demo_••••••••" onClose={() => undefined} /></div></Tile>
    <Tile title="Copy and relative time"><div className="flex flex-wrap items-center gap-3"><CopyButton value="evt_20261229_0001" label="Copy event ID" /><RelativeTime value="2026-12-29T11:55:00.000Z" now={Date.parse("2026-12-29T12:00:00.000Z")} /></div></Tile>
    <Tile title="JSON viewer"><JsonViewerLazy value={{ event: "order.created", id: "evt_01H...", payload: { order_id: "ord_1001", amount: 4200 } }} /></Tile>
    <Tile title="Filter bar"><FilterBar status="all" endpoint="all" statuses={[{ value: "all", label: "All statuses" }, { value: "failed", label: "Failed" }]} endpoints={[{ value: "all", label: "All endpoints" }, { value: "orders", label: "Orders webhook" }]} onStatusChange={() => undefined} onEndpointChange={() => undefined} onClear={() => undefined} /></Tile>
    <Tile title="Form fields"><div className="grid gap-3"><FormField id="name" label="Endpoint name" defaultValue="Orders webhook" /><FormField id="url" label="URL" defaultValue="http://localhost" error="URL must start with https://" /><FormField id="disabled" label="Disabled field" defaultValue="Read only" disabled /></div></Tile>
    <Tile title="Data table shell" className="xl:col-span-2"><div className="grid gap-3"><TableState label="Loading"><div className="grid gap-2"><div className="h-3 w-24 animate-pulse rounded bg-muted" /><div className="h-8 animate-pulse rounded bg-muted" /></div></TableState><TableState label="Empty"><EmptyState title="No deliveries" description="New deliveries will appear here." /></TableState><TableState label="Error"><ErrorState title="Could not load" description="Try loading deliveries again." action={<Button size="sm" variant="secondary">Retry</Button>} /></TableState><TableState label="Data"><table className="w-full table-fixed text-left text-sm"><thead><tr className="border-b border-border text-muted-foreground"><th className="w-2/3 py-2 font-normal">Event</th><th className="w-1/3 py-2 text-right font-normal">Attempts</th></tr></thead><tbody><tr className="h-12 border-b border-border"><td className="truncate pr-2" title="organization.membership.permission.changed.extended.v2">organization.membership.permission.changed.extended.v2</td><td className="text-right tabular-nums">2</td></tr></tbody></table></TableState></div></Tile>
    <Tile title="Toast feedback"><ToastShowcase /></Tile>
  </div></div></AppShell>;
}