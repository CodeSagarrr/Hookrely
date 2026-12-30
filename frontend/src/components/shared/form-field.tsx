/*
 * Label, input and helper or error message as one accessible form field.
 * The native input receives its type, value and interaction attributes.
 * Disabled inputs use the muted token and a not-allowed cursor.
 */
import type { InputHTMLAttributes } from "react";
import { Input } from "@/components/ui/input";

export function FormField({ label, error, helper, id, ...props }: InputHTMLAttributes<HTMLInputElement> & { id: string; label: string; error?: string; helper?: string }) {
  const messageId = `${id}-message`;
  return <div className="grid gap-1.5"><label htmlFor={id} className="text-sm text-muted-foreground">{label}</label><Input id={id} aria-invalid={Boolean(error)} aria-describedby={error || helper ? messageId : undefined} className={error ? "border-danger" : ""} {...props} />{(error || helper) && <p id={messageId} className={`text-xs ${error ? "text-danger" : "text-muted-foreground"}`}>{error || helper}</p>}</div>;
}
