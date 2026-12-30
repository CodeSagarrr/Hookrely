/*
 * Centered empty view with an icon, short explanation and next action.
 * The parent card or page controls the available width.
 * Action content is supplied by the composition root.
 */
import type { ReactNode } from "react";
import { Inbox } from "lucide-react";

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center gap-3 py-8 text-center"><Inbox aria-hidden="true" size={40} strokeWidth={1.75} className="text-muted-foreground" /><h3 className="text-base font-medium">{title}</h3><p className="max-w-sm text-sm text-muted-foreground">{description}</p>{action}</div>;
}

