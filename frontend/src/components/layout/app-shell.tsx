/*
 * Main dashboard frame with a fixed navigation rail and content area.
 * It receives the sidebar and route content as slots from the page.
 * Individual routes decide which navigation item is active.
 */
import type { ReactNode } from "react";
import { AuthenticatedShell } from "./authenticated-shell";

export function AppShell({
  sidebar,
  children,
}: {
  sidebar: ReactNode;
  children: ReactNode;
}) {
  return <AuthenticatedShell sidebar={sidebar}>{children}</AuthenticatedShell>;
}
