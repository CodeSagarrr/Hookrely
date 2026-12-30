/*
 * Endpoints list with create flow, status badges and URL mock states.
 * New endpoint secrets appear only in the one-time reveal dialog.
 * A tenant can create up to twenty endpoints.
 */
"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { RelativeTime } from "@/components/shared/relative-time";
import { EndpointCreateDialog } from "./endpoint-create-dialog";
import { SecretRevealDialog } from "@/components/shared/secret-reveal-dialog";
import { mockModeFromSearch } from "@/mocks/utils";
import { createEndpoint, listEndpoints } from "../api";
import type { Endpoint } from "@/types/db";
import type { EndpointInput } from "../types";

export function EndpointsList() {
  const router = useRouter();
  const search = useSearchParams().toString();
  const [items, setItems] = useState<Endpoint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [secret, setSecret] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  useEffect(() => {
    let active = true;
    void listEndpoints(mockModeFromSearch(search)).then((rows) => { if (active) { setItems(rows); setError(false); } }).catch(() => { if (active) { setItems([]); setError(true); } }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [search, retryKey]);
  async function create(input: EndpointInput) {
    const result = await createEndpoint(input);
    setItems((rows) => [result.endpoint, ...rows]);
    setCreateOpen(false);
    setSecret(result.secret);
    toast.success("Endpoint created");
    return result;
  }
  const retry = () => { setLoading(true); setError(false); setRetryKey((key) => key + 1); };
  const list = loading ? <div role="status" className="rounded-xl bg-card p-6 text-sm text-muted-foreground">Loading endpoints</div> : error ? <ErrorState title="Could not load endpoints" description="Check your connection and try again." action={<Button variant="secondary" onClick={retry}>Retry</Button>} /> : items.length === 0 ? <DataTableShell label="Empty endpoints"><EmptyState title="No endpoints yet" description="Add an endpoint to receive webhook deliveries." action={<Button onClick={() => setCreateOpen(true)}>Add endpoint</Button>} /></DataTableShell> : <DataTableShell label="Endpoints"><table className="w-full table-fixed text-left text-sm"><thead><tr className="h-10 border-b border-border text-muted-foreground"><th className="w-1/3 px-6 font-normal">URL</th><th className="w-1/4 px-3 font-normal">Description</th><th className="w-1/6 px-3 font-normal">Status</th><th className="w-1/4 px-6 text-right font-normal">Created</th></tr></thead><tbody>{items.map((endpoint) => <tr key={endpoint.id} tabIndex={0} role="link" aria-label={`Open endpoint ${endpoint.url}`} onClick={() => router.push(`/endpoints/${endpoint.id}`)} onKeyDown={(event) => { if (event.key === "Enter") router.push(`/endpoints/${endpoint.id}`); }} className="h-12 cursor-pointer border-b border-border hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"><td className="truncate px-6 font-mono text-xs" title={endpoint.url}>{endpoint.url}</td><td className="truncate px-3" title={endpoint.description ?? "No description"}>{endpoint.description ?? "—"}</td><td className="px-3"><StatusBadge label={endpoint.status === "active" ? "Active" : "Disabled"} /></td><td className="px-6 text-right"><RelativeTime value={endpoint.created_at} now={Date.parse("2026-12-29T12:00:00.000Z")} /></td></tr>)}</tbody></table></DataTableShell>;
  return <><section className="grid gap-6"><header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-semibold leading-8">Endpoints</h1><p className="mt-1 text-sm text-muted-foreground">Manage webhook destinations.</p></div><Button disabled={items.length >= 20} onClick={() => setCreateOpen(true)}>Add endpoint</Button></header>{items.length >= 20 && <p className="text-sm text-muted-foreground">You have reached the 20 endpoint limit.</p>}{list}</section><EndpointCreateDialog open={createOpen} onCancel={() => setCreateOpen(false)} onCreate={create} /><SecretRevealDialog open={Boolean(secret)} secret={secret ?? ""} onClose={() => setSecret(null)} /></>;
}