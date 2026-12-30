import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { ApiKeysList } from "@/features/api-keys/components/api-keys-list";
export default function Page() {
  return (
    <AppShell sidebar={<Sidebar active="api-keys" />}>
      <div className="mx-auto grid max-w-7xl gap-4 p-6">
        <Suspense
          fallback={<div className="h-96 animate-pulse rounded-xl bg-card" />}
        >
          <ApiKeysList />
        </Suspense>
      </div>
    </AppShell>
  );
}
