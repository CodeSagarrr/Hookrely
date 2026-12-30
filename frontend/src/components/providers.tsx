/*
 * Provides one browser-owned TanStack Query client to the application tree.
 * Root layout wraps its route content with this client boundary.
 * Query Devtools are intentionally omitted from this foundation setup.
 */
"use client";

import { useState, type ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { createQueryClient } from "../../lib/query-client";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
