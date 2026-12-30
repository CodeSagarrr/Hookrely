/*
 * Shared text input primitive with the dashboard token styling.
 * FormField and standalone controls reuse it for consistent focus and errors.
 * Native input attributes are forwarded to the rendered input element.
 */
import type { InputHTMLAttributes } from "react";

export function Input({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`h-10 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground ${className}`} {...props} />;
}
