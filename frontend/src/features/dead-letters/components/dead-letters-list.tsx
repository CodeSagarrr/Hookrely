/*
 * Dead-letter list with empty, error, loading and data states.
 * A replay requires confirmation and removes the row after success.
 * URL mock switches expose the review states without backend calls.
 */
"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { RelativeTime } from "@/components/shared/relative-time";
import { mockModeFromSearch } from "@/mocks/utils";
import { listDeadLetters, replayDeadLetter } from "../api";
import type { DeadLetterItem } from "../types";

export function DeadLettersList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [items, setItems] = useState<DeadLetterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [target, setTarget] = useState<DeadLetterItem | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    let active = true;
    void listDeadLetters(mockModeFromSearch(search)).then((rows) => { if (active) { setItems(rows); setError(false); } }).catch(() => { if (active) { setItems([]); setError(true); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, retryKey]);
  async function replay() {
    if (!target) return;
    try { await replayDeadLetter(target.id); setItems((rows) => rows.filter((row) => row.id !== target.id)); setTarget(null); toast.success("Delivery replayed"); }
    catch { toast.error("Could not replay delivery"); }
  }
  const retry = () => { setLoading(true); setError(false); setRetryKey((key) => key + 1); };
  const view = loading ? <div role="status" className="rounded-xl bg-card p-6 text-sm text-muted-foreground">Loading dead letters</div> : error ? <ErrorState title="Could not load dead letters" description="Check your connection and try again." action={<Button variant="secondary" onClick={retry}>Retry</Button>} /> : items.length === 0 ? <DataTableShell label="Empty dead letters"><EmptyState title="No dead letters" description="Failed deliveries will appear here." /></DataTableShell> : <DataTableShell label="Dead letters"><table className="w-full table-fixed text-left text-sm"><thead><tr className="h-10 border-b border-border text-muted-foreground"><th className="w-1/4 px-6 font-normal">Event type</th><th className="w-1/3 px-3 font-normal">Endpoint</th><th className="w-1/6 px-3 font-normal">Last error</th><th className="w-1/12 px-3 text-right font-normal">Attempts</th><th className="w-1/6 px-6 text-right font-normal">Created</th><th className="px-3 font-normal">Action</th></tr></thead><tbody>{items.map((item) => <tr key={item.id} className="h-12 border-b border-border"><td className="truncate px-6" title={item.event_type}>{item.event_type}</td><td className="truncate px-3 font-mono text-xs" title={item.endpoint_url}>{item.endpoint_url}</td><td className="truncate px-3" title={item.last_error ?? ""}>{item.last_error ?? "Unknown error"}</td><td className="px-3 text-right tabular-nums">{item.attempt_count}</td><td className="px-6 text-right"><RelativeTime value={item.created_at} now={Date.parse("2026-12-29T12:00:00.000Z")} /></td><td className="px-3"><Button size="sm" variant="secondary" onClick={() => setTarget(item)}>Replay</Button></td></tr>)}</tbody></table></DataTableShell>;
  return <><section className="grid gap-6"><header><h1 className="text-2xl font-semibold leading-8">Dead letters</h1><p className="mt-1 text-sm text-muted-foreground">Failed deliveries that need another attempt.</p></header>{view}</section><ConfirmDialog open={Boolean(target)} title="Replay this delivery?" description="The failed delivery will be queued again." onCancel={() => setTarget(null)} onConfirm={() => void replay()} /></>;
}