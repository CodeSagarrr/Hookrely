/*
 * Plain-text JSON viewer for event payloads and response details.
 * Values are formatted as text, never interpreted as markup.
 * The caller passes the object to display.
 */
export function JsonViewer({ value }: { value: unknown }) {
  return <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 font-mono text-xs" aria-label="JSON payload">{JSON.stringify(value, null, 2)}</pre>;
}
