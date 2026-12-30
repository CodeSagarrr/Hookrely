/*
 * Error feedback with a clear message and an optional retry action.
 * It mirrors EmptyState spacing so data views remain visually stable.
 * The retry control is passed in by the caller.
 */
import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";

export function ErrorState({ title = "Something went wrong", description, action }: { title?: string; description: string; action?: ReactNode }) {
  return <div role="alert" className="flex flex-col items-center gap-3 py-8 text-center"><CircleAlert aria-hidden="true" size={40} strokeWidth={1.75} className="text-danger" /><h3 className="text-base font-medium">{title}</h3><p className="max-w-sm text-sm text-muted-foreground">{description}</p>{action}</div>;
}

