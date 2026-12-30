/*
 * Borderless table frame with consistent horizontal overflow behavior.
 * Table headers, rows, empty and loading states arrive through children.
 * The accessible label describes the table placed inside the shell.
 */
import type { ReactNode } from "react";

export function DataTableShell({ children, label }: { children: ReactNode; label: string }) {
  return <div role="region" aria-label={label} className="overflow-hidden rounded-xl bg-card"><div className="overflow-x-auto">{children}</div></div>;
}
