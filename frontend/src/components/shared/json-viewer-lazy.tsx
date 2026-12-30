/*
 * Deferred JSON viewer for routes that display event payloads.
 * A matching skeleton reserves space while the viewer loads.
 * Import this wrapper from pages instead of the full viewer.
 */
import dynamic from "next/dynamic";

export const JsonViewerLazy = dynamic(
  () => import("./json-viewer").then((module) => module.JsonViewer),
  {
    loading: () => (
      <div
        aria-label="Loading JSON"
        className="h-24 animate-pulse rounded-md bg-muted"
      />
    ),
  },
);
