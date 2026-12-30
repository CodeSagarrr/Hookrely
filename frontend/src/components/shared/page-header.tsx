/*
 * Consistent page title, optional description and route actions.
 * The title and description are plain text supplied by a page.
 * Actions are composed by the page and passed through the actions slot.
 */
import type { ReactNode } from "react";
import Link from "next/link";

export function PageHeader({ title, description, actions, backHref }: { title: string; description?: string; actions?: ReactNode; backHref?: string }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        {backHref && <Link href={backHref} className="text-sm text-muted-foreground underline-offset-4 hover:underline">Back</Link>}
        <div>
          <h1 className="text-2xl font-semibold leading-8">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

