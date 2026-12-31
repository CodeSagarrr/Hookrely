/*
 * Waits for the session profile before revealing dashboard route content.
 * It receives the existing sidebar and page as slots from the server shell.
 * A compact loading shell prevents protected content flashing during startup.
 */
"use client";

import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/hooks/use-me";

function ShellSkeleton() {
  return (
    <div
      className="min-h-screen bg-background lg:flex"
      aria-label="Loading dashboard"
      aria-busy="true"
    >
      <aside className="hidden w-56 shrink-0 bg-card p-6 lg:block">
        <div className="h-5 w-28 animate-pulse rounded-md bg-muted" />
        <div className="mt-10 grid gap-3">
          {[0, 1, 2, 3, 4].map((row) => (
            <div key={row} className="h-10 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-6">
        <div className="mx-auto grid max-w-7xl gap-4">
          <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-48 animate-pulse rounded-xl bg-card" />
        </div>
      </main>
    </div>
  );
}

export function AuthenticatedShell({
  sidebar,
  children,
}: {
  sidebar: ReactNode;
  children: ReactNode;
}) {
  const session = useMe();
  if (session.isPending) return <ShellSkeleton />;
  if (session.isError) {
    return (
      <main className="grid min-h-screen place-items-center bg-background p-6">
        <div role="alert" className="grid gap-4 text-sm">
          Unable to load your session.
          <Button variant="secondary" onClick={() => void session.refetch()}>
            Try again
          </Button>
        </div>
      </main>
    );
  }
  return (
    <div className="min-h-screen bg-background lg:flex">
      {sidebar}
      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
