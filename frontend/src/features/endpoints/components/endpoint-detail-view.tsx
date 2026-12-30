"use client";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { SecretRevealDialog } from "@/components/shared/secret-reveal-dialog";
import { CopyButton } from "@/components/shared/copy-button";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { getEndpoint, rotateEndpointSecret, setEndpointStatus, updateEndpoint } from "../api";
import { mockModeFromSearch } from "@/mocks/utils";
import type { Endpoint } from "@/types/db";
export function EndpointDetailView({ id }: { id: string }) {
 const search = useSearchParams().toString(); const [row,setRow]=useState<Endpoint|null>(null); const [loading,setLoading]=useState(true); const [error,setError]=useState(false); const [url,setUrl]=useState(""); const [description,setDescription]=useState(""); const [confirm,setConfirm]=useState<"disable"|"enable"|"rotate"|null>(null); const [secret,setSecret]=useState<string|null>(null);
 useEffect(()=>{let active=true;void getEndpoint(id,mockModeFromSearch(search)).then(value=>{if(active){setRow(value);setUrl(value?.url??"");setDescription(value?.description??"");setError(false)}}).catch(()=>{if(active)setError(true)}).finally(()=>{if(active)setLoading(false)});return()=>{active=false}},[id,search]);
 if(loading)return <div role="status" className="rounded-xl bg-card p-6 text-sm text-muted-foreground">Loading endpoint</div>; if(error)return <ErrorState title="Could not load endpoint" description="Check your connection and try again."/>; if(!row)return <EmptyState title="Endpoint not found" description="This endpoint may have been removed."/>;
 async function save(){try{setRow(await updateEndpoint(id,{url,description:description||null}));toast.success("Endpoint saved")}catch(e){toast.error(e instanceof Error?e.message:"Could not save endpoint")}}
 async function confirmAction(){if(confirm==="rotate"){setSecret(await rotateEndpointSecret(id));toast.success("Signing secret rotated")}else if(confirm){const value=await setEndpointStatus(id,confirm==="enable"?"active":"disabled");setRow({...value});toast.success(confirm==="enable"?"Endpoint enabled":"Endpoint disabled")}setConfirm(null)}
 const next=row.status==="active"?"disable":"enable";
 return <section className="grid gap-6"><header className="flex flex-wrap items-start justify-between gap-4"><div><Link className="text-sm text-muted-foreground hover:text-foreground" href="/endpoints">Endpoints</Link><h1 className="mt-2 text-2xl font-semibold">Endpoint</h1><p className="mt-1 font-mono text-xs text-muted-foreground">{row.id}</p></div><StatusBadge label={row.status==="active"?"Active":"Disabled"}/></header><div className="grid gap-6 rounded-xl border border-border bg-card p-6 lg:grid-cols-2"><FormField id="endpoint-url" label="Destination URL" value={url} onChange={e=>setUrl(e.target.value)}/><FormField id="endpoint-description" label="Description" value={description} onChange={e=>setDescription(e.target.value)}/><div className="flex flex-wrap gap-2 lg:col-span-2"><Button onClick={save}>Save changes</Button><Button variant="secondary" onClick={()=>setConfirm(next)}>{row.status==="active"?"Disable endpoint":"Enable endpoint"}</Button><Button variant="secondary" onClick={()=>setConfirm("rotate")}>Rotate signing secret</Button></div></div><section className="grid gap-3 rounded-xl border border-border bg-card p-6"><h2 className="font-medium">Signature verification</h2><p className="text-sm text-muted-foreground">Verify the webhook signature with your endpoint secret.</p><div className="flex items-center justify-between gap-3 rounded-md bg-muted p-3"><code className="overflow-hidden text-ellipsis font-mono text-xs">const signature = verifyWebhook(request, endpointSecret);</code><CopyButton value="const signature = verifyWebhook(request, endpointSecret);"/></div></section><ConfirmDialog open={Boolean(confirm)} title={confirm==="rotate"?"Rotate signing secret?":`${confirm} endpoint?`} description={confirm==="rotate"?"The previous signing secret will stop validating new deliveries.":"You can change this endpoint status again at any time."} destructive={confirm!=="enable"} onCancel={()=>setConfirm(null)} onConfirm={()=>void confirmAction()}/><SecretRevealDialog open={Boolean(secret)} secret={secret??""} onClose={()=>setSecret(null)}/></section>;
}

