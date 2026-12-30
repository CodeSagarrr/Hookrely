/*
 * Confirm or cancel panel for replay and destructive endpoint actions.
 * Open state and callbacks belong to the smallest interactive caller.
 * The confirm action is dark unless the caller marks it destructive.
 */
"use client";
import { Button } from "@/components/ui/button";

export function ConfirmDialog({ open, title, description, destructive = false, onConfirm, onCancel }: { open: boolean; title: string; description: string; destructive?: boolean; onConfirm: () => void; onCancel: () => void }) {
  if (!open) return null;
  return <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="rounded-xl bg-card p-5 shadow-lg"><h3 id="confirm-title" className="text-base font-medium">{title}</h3><p className="mt-2 text-sm text-muted-foreground">{description}</p><div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={onCancel}>Cancel</Button><Button variant={destructive ? "destructive" : "default"} onClick={onConfirm}>Confirm</Button></div></div>;
}