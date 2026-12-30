/*
 * Endpoint creation dialog with URL validation and server-style errors.
 * The caller receives the new endpoint and one-time secret after creation.
 * The localhost case mirrors the mocked API rejection.
 */
"use client";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/shared/form-field";
import type { CreatedEndpoint, EndpointInput } from "../types";

export function EndpointCreateDialog({ open, onCancel, onCreate }: { open: boolean; onCancel: () => void; onCreate: (input: EndpointInput) => Promise<CreatedEndpoint> }) {
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  if (!open) return null;
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const input = { url: String(form.get("url") ?? ""), description: String(form.get("description") ?? "") || null };
    if (!input.url.startsWith("https://")) { setError("URL must start with https://"); return; }
    setSaving(true); setError("");
    try { await onCreate(input); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Could not create endpoint."); }
    finally { setSaving(false); }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-foreground/40 p-6"><section role="dialog" aria-modal="true" aria-labelledby="create-endpoint-title" className="w-full max-w-md rounded-xl bg-card p-6 shadow-lg"><h2 id="create-endpoint-title" className="text-base font-medium">Add endpoint</h2><p className="mt-1 text-sm text-muted-foreground">Choose where webhook deliveries should go.</p><form className="mt-5 grid gap-4" onSubmit={submit}><FormField id="new-endpoint-url" name="url" label="Endpoint URL" type="url" placeholder="https://example.com/webhooks" required error={error} /><label htmlFor="new-endpoint-description" className="grid gap-1.5 text-sm text-muted-foreground">Description<textarea id="new-endpoint-description" name="description" rows={3} className="rounded-md border border-input bg-card p-3 text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" /></label>{error && <p role="alert" className="text-xs text-danger">{error}</p>}<div className="flex justify-end gap-2"><Button type="button" variant="outline" onClick={onCancel}>Cancel</Button><Button disabled={saving}>{saving ? "Creating…" : "Create endpoint"}</Button></div></form></section></div>;
}