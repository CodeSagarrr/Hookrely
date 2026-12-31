/*
 * Creates the shared TanStack Query client with application retry defaults.
 * A provider owns one instance so server renders never share cached user data.
 * Global unauthorized responses clear that cache and return the browser to login.
 */
import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { ApiError } from "../src/lib/api";

function handleUnauthorized(): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname === "/login") return;
  window.location.replace("/login");
}

function shouldRetry(failureCount: number, error: Error): boolean {
  if (error instanceof ApiError) {
    return error.status >= 500 && failureCount < 1;
  }
  return failureCount < 1;
}

export function createQueryClient(): QueryClient {
  const onError = (error: Error) => {
    if (error instanceof ApiError && error.status === 401) handleUnauthorized();
  };

  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: shouldRetry,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: shouldRetry },
    },
  });
}
