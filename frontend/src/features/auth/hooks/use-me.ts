/*
 * Loads the signed-in user's session profile for the dashboard shell.
 * The shared me query key keeps sidebar and shell reads in the same cache.
 * Session data stays in TanStack Query rather than component state.
 */
import { useQuery } from "@tanstack/react-query";
import { ApiError } from "@/lib/api";
import { getMe } from "../api";
import { queryKeys } from "@/lib/query-keys";

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me(),
    queryFn: getMe,
    staleTime: 5 * 60 * 1000,
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status === 401) &&
      failureCount < 1 &&
      (!(error instanceof ApiError) || error.status >= 500),
  });
}
