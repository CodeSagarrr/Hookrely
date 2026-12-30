/*
 * Interactive Events list with URL filters and cursor-based load more.
 * It asks the feature mock API for each page and handles all four states.
 * Query parameters make data, empty, error and slow fixtures reviewable.
 */
"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/shared/page-header";
import { FilterBar } from "@/components/shared/filter-bar";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { DataTableShell } from "@/components/shared/data-table-shell";
import { mockModeFromSearch } from "@/mocks/utils";
import { getEventEndpointOptions, listEvents } from "../api";
import type { EventListItem } from "../types";
import { EventsTableLoading } from "./events-table-loading";
import { EventsTable } from "./events-table";

const statuses = [
  { value: "all", label: "All statuses" },
  { value: "pending", label: "Queued or retrying" },
  { value: "in_progress", label: "Sending" },
  { value: "succeeded", label: "Delivered" },
  { value: "dead", label: "Failed" },
];
const endpointOptions = getEventEndpointOptions();

export function EventsList() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const [items, setItems] = useState<EventListItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [moreError, setMoreError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams(search);
    void listEvents({
      status: query.get("status") ?? "all",
      endpointId: query.get("endpoint") ?? "all",
      mock: mockModeFromSearch(search),
    })
      .then((page) => {
        if (active) {
          setItems(page.items);
          setNextCursor(page.next_cursor);
          setHasError(false);
          setMoreError(false);
        }
      })
      .catch(() => {
        if (active) {
          setItems([]);
          setNextCursor(null);
          setHasError(true);
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, retryKey]);

  function navigateFilters(query: URLSearchParams) {
    query.delete("cursor");
    setItems([]);
    setIsLoading(true);
    setHasError(false);
    const suffix = query.toString();
    router.replace(suffix ? `/events?${suffix}` : "/events", { scroll: false });
  }
  function updateFilter(key: string, value: string) {
    const query = new URLSearchParams(search);
    if (value === "all") query.delete(key);
    else query.set(key, value);
    navigateFilters(query);
  }
  function retry() {
    setIsLoading(true);
    setHasError(false);
    setRetryKey((value) => value + 1);
  }

  async function loadMore() {
    if (!nextCursor) return;
    const query = new URLSearchParams(search);
    setIsLoadingMore(true);
    setMoreError(false);
    try {
      const page = await listEvents({
        status: query.get("status") ?? "all",
        endpointId: query.get("endpoint") ?? "all",
        cursor: nextCursor,
        mock: mockModeFromSearch(search),
      });
      setItems((current) => [...current, ...page.items]);
      setNextCursor(page.next_cursor);
    } catch {
      setMoreError(true);
    } finally {
      setIsLoadingMore(false);
    }
  }

  const query = new URLSearchParams(search);
  const body = isLoading ? (
    <EventsTableLoading />
  ) : hasError ? (
    <ErrorState
      title="Could not load events"
      description="Check your connection and try again."
      action={
        <Button variant="secondary" onClick={retry}>
          Retry
        </Button>
      }
    />
  ) : items.length === 0 ? (
    <DataTableShell label="Empty events">
      <EmptyState
        title="No events found"
        description="Send an event to an endpoint to see it here."
      />
    </DataTableShell>
  ) : (
    <EventsTable items={items} onOpen={(id) => router.push(`/events/${id}`)} />
  );
  return (
    <section className="grid gap-6">
      <PageHeader
        title="Events"
        description="Recent events sent to your endpoints."
        actions={
          <Button variant="secondary" onClick={retry}>
            <RefreshCw size={16} />
            Refresh
          </Button>
        }
      />
      <div className="rounded-xl bg-card p-4">
        <FilterBar
          status={query.get("status") ?? "all"}
          endpoint={query.get("endpoint") ?? "all"}
          statuses={statuses}
          endpoints={endpointOptions}
          onStatusChange={(value) => updateFilter("status", value)}
          onEndpointChange={(value) => updateFilter("endpoint", value)}
          onClear={() => {
            const clean = new URLSearchParams(search);
            clean.delete("status");
            clean.delete("endpoint");
            navigateFilters(clean);
          }}
        />
      </div>
      {body}
      {moreError && (
        <ErrorState
          title="Could not load more events"
          description="Try loading the next page again."
          action={
            <Button variant="secondary" onClick={loadMore}>
              Retry
            </Button>
          }
        />
      )}
      {nextCursor && !isLoading && !hasError && (
        <div className="flex justify-center">
          <Button
            variant="secondary"
            disabled={isLoadingMore}
            onClick={loadMore}
          >
            {isLoadingMore ? "Loadingâ€¦" : "Load more"}
          </Button>
        </div>
      )}
    </section>
  );
}
