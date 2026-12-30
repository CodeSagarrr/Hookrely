/*
 * Event detail loading, error, payload, delivery and replay composition.
 * It uses the URL mock switch and the event feature access functions.
 * An in-progress seed delivery simulates success after eight seconds.
 */
"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CopyButton } from "@/components/shared/copy-button";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { JsonViewerLazy } from "@/components/shared/json-viewer-lazy";
import { RelativeTime } from "@/components/shared/relative-time";
import { StatusBadge } from "@/components/shared/status-badge";
import { mockModeFromSearch } from "@/mocks/utils";
import { getEventDetail, markActiveDeliverySucceeded, replayEvent } from "../api";
import type { EventDetailView } from "../types";

function labelFor(status: string, attempts: number) {
  if (status === "in_progress") return "Sending" as const;
  if (status === "succeeded") return "Delivered" as const;
  if (status === "dead") return "Failed" as const;
  return attempts > 0 ? "Retrying" as const : "Queued" as const;
}

export function EventDetailViewPage({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [detail, setDetail] = useState<EventDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [replaying, setReplaying] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    void getEventDetail(id, mockModeFromSearch(search)).then((result) => { if (active) { setDetail(result); setFailed(false); } }).catch(() => { if (active) { setDetail(null); setFailed(true); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, search, refreshKey]);

  useEffect(() => {
    if (!detail?.deliveries.some((row) => row.status === "in_progress")) return;
    const timer = window.setTimeout(() => { markActiveDeliverySucceeded(id); setRefreshKey((value) => value + 1); }, 8000);
    return () => window.clearTimeout(timer);
  }, [detail, id]);

  async function confirmReplay() {
    setReplaying(true);
    try { await replayEvent(id); setConfirm(false); setRefreshKey((value) => value + 1); toast.success("Replay queued"); }
    catch { toast.error("This event cannot be replayed right now"); }
    finally { setReplaying(false); }
  }

  if (loading) return <div role="status" className="rounded-xl bg-card p-6 text-sm text-muted-foreground">Loading event details</div>;
  if (failed) return <ErrorState title="Could not load event" description="Check your connection and try again." action={<Button variant="secondary" onClick={() => { setLoading(true); setRefreshKey((value) => value + 1); }}>Retry</Button>} />;
  if (!detail) return <EmptyState title="Event not found" description="This event is not in the current mock data." />;
  const activeDelivery = detail.deliveries.some((row) => row.status === "pending" || row.status === "in_progress");
  const replayDisabled = activeDelivery || detail.endpoint.status === "disabled";
  return <div className="grid gap-4"><header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs text-muted-foreground">Event</p><h1 className="break-words text-2xl font-semibold">{detail.event.event_type}</h1><p className="mt-1 font-mono text-xs text-muted-foreground">{detail.event.id}</p></div><div className="flex gap-2"><CopyButton value={detail.event.id} label="Copy ID" /><Button disabled={replayDisabled || replaying} title={replayDisabled ? "Replay is unavailable while a delivery is active or the endpoint is disabled" : undefined} onClick={() => setConfirm(true)}>{replaying ? "Replaying…" : "Replay"}</Button></div></header>
    <div className="grid gap-4 lg:grid-cols-3"><section className="grid gap-4 lg:col-span-2"><article className="rounded-xl bg-card p-6"><h2 className="mb-4 text-base font-medium">Payload</h2><JsonViewerLazy value={detail.event.payload} /></article><article className="rounded-xl bg-card p-6"><h2 className="mb-4 text-base font-medium">Deliveries</h2><div className="grid gap-3">{detail.deliveries.map((delivery) => <div key={delivery.id} className="rounded-md border border-border p-4"><div className="flex flex-wrap items-center justify-between gap-3"><code className="font-mono text-xs">{delivery.id}</code><StatusBadge label={labelFor(delivery.status, delivery.attempt_count)} /></div><p className="mt-2 text-sm text-muted-foreground">{delivery.attempt_count} / {delivery.max_attempts} attempts{delivery.next_attempt_at ? ` · next ${new Date(delivery.next_attempt_at).toISOString()}` : ""}</p>{delivery.is_replay && <p className="mt-1 text-xs text-muted-foreground">Replay delivery</p>}</div>)}</div></article></section><aside className="grid content-start gap-4"><section className="rounded-xl bg-card p-6"><h2 className="mb-3 text-base font-medium">Event details</h2><dl className="grid gap-3 text-sm"><div><dt className="text-muted-foreground">Endpoint</dt><dd className="mt-1 break-all font-mono text-xs">{detail.endpoint.url}</dd></div><div><dt className="text-muted-foreground">Created</dt><dd className="mt-1"><RelativeTime value={detail.event.created_at} now={Date.parse("2026-12-29T12:00:00.000Z")} /></dd></div></dl></section><section className="rounded-xl bg-card p-6"><h2 className="mb-3 text-base font-medium">Attempts</h2>{detail.deliveries.flatMap((delivery) => delivery.attempts).length === 0 ? <p className="text-sm text-muted-foreground">No delivery attempts yet.</p> : <div className="grid gap-2">{detail.deliveries.flatMap((delivery) => delivery.attempts).map((attempt) => <div key={attempt.id} className="flex justify-between border-b border-border py-2 text-xs"><span>Attempt {attempt.attempt_number}</span><span className="tabular-nums">{attempt.response_status ?? attempt.error_type ?? "—"}</span></div>)}</div>}</section></aside></div><ConfirmDialog open={confirm} title="Replay this event?" description="A new delivery will be queued for this endpoint." onCancel={() => setConfirm(false)} onConfirm={() => void confirmReplay()} /></div>;
}