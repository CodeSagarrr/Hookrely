import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { OverviewView } from "@/features/overview/components/overview-view";
export default function Page() {
  return (
    <AppShell sidebar={<Sidebar active="overview" deadCount={14} />}>
      <div className="mx-auto grid max-w-7xl gap-4 p-6">
        <Suspense
          fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}
        >
          <OverviewView />
        </Suspense>
      </div>
    </AppShell>
  );
}
