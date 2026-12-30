/*
 * One-time secret reveal panel with an explicit saved-secret acknowledgement.
 * The secret is cleared when the panel closes or is acknowledged.
 * The caller owns the secret lifecycle and open state.
 */
"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";

export function SecretRevealDialog({ open, secret, onClose }: { open: boolean; secret: string; onClose: () => void }) {
  const [saved, setSaved] = useState(false);
  if (!open) return null;
  function closeDialog() {
    setSaved(false);
    onClose();
  }
  return <div role="dialog" aria-modal="true" aria-labelledby="secret-title" className="rounded-xl bg-card p-5 shadow-lg"><h3 id="secret-title" className="text-base font-medium">Save your secret</h3><p className="mt-2 text-sm text-muted-foreground">This value will only be shown once.</p><code className="mt-3 block break-all rounded-md bg-muted p-3 font-mono text-xs">{secret}</code><label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={saved} onChange={(event) => setSaved(event.target.checked)} />I have saved this secret</label><div className="mt-4 flex justify-end"><Button disabled={!saved} onClick={closeDialog}>Done</Button></div></div>;
}

