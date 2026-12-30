/*
 * Sonner toast examples and the app-level notification viewport.
 * Buttons trigger success, error and loading feedback for review.
 * Each action uses the same secondary button width and treatment.
 */
"use client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export function ToastShowcase() {
  return <div className="grid gap-3"><div className="grid gap-2"><Button className="w-full justify-start" size="sm" variant="secondary" onClick={() => toast.success("Delivery succeeded", { duration: 4000 })}>Success toast</Button><Button className="w-full justify-start" size="sm" variant="secondary" onClick={() => toast.error("Delivery failed", { duration: Infinity })}>Error toast</Button><Button className="w-full justify-start" size="sm" variant="secondary" onClick={() => toast.loading("Sending webhookâ€¦")}>Loading toast</Button></div><p className="text-xs text-muted-foreground">Success closes after 4 seconds. Errors stay until closed.</p></div>;
}