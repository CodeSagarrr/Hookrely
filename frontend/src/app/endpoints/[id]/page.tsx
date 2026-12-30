import { Suspense } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Sidebar } from "@/components/layout/sidebar";
import { EndpointDetailView } from "@/features/endpoints/components/endpoint-detail-view";
export default async function EndpointPage({params}:{params:Promise<{id:string}>}) { const {id}=await params; return <AppShell sidebar={<Sidebar active="endpoints"/>}><div className="mx-auto grid max-w-7xl gap-4 p-6"><Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-card"/>}><EndpointDetailView id={id}/></Suspense></div></AppShell>; }
