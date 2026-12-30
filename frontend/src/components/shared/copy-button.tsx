/*
 * Clipboard action with a brief copied confirmation for accessible feedback.
 * It accepts the exact text supplied by the containing page.
 * Clipboard access happens only after the user activates the button.
 */
"use client";
import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { Button } from "@/components/ui/button";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  async function copyValue() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }
  return <Button type="button" variant="outline" size="sm" onClick={copyValue} aria-label={`${label} ${value}`}><span>{copied ? "Copied" : label}</span>{copied ? <Check size={16} /> : <Copy size={16} />}</Button>;
}
