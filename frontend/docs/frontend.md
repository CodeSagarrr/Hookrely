Hookrelay Frontend: Build Instructions (UI only, dummy data)

Read in this order: docs/UI_RULES.md → docs/DESIGN_SYSTEM.md → this file → the ticket (FEATURE_TICKETS_1.md, HR-033 to HR-042) → FRONTEND_SPECIFICATION.md.

1. Scope of this phase

Phase 1 (UI prototype with dummy data) is finished. Phase 2 (real data, page by page) is in section 11. Sections 1 to 10 stay valid; read section 11 for anything about data, axios, TanStack Query or redesign.

Build every page of the dashboard with dummy data only. No backend calls, no TanStack Query, no auth cookies.
Goal: all pages, all states (loading, empty, error, data), correct look, production-level structure.
Later phases (not now): replace the dummy data layer with an axios instance (lib/api.ts, withCredentials: true, same ApiError shape) + TanStack Query, add middleware auth guard. Do not install or use axios in this phase.
Stack: Next.js App Router, TypeScript, Tailwind v4 (tokens in globals.css), shadcn/ui, React Hook Form + Zod, lucide-react.

Pages to build: /login, /signup, / (Overview), /events, /events/[id], /dead-letters, /endpoints, /endpoints/[id], /api-keys.

2. Core coding rules
Comment first. Every file starts with a 3 to 6 line comment: what it is, what it receives, where it is used. Write the comment before the code.
Small files. One component per file. Max about 120 lines per component file. If it grows, split it. A function does one thing and stays under 30 lines.
Simple code. No clever abstractions, no generic "factory" helpers, no premature hooks. Prefer plain props and plain JSX.
Use shadcn for small parts (Button, Input, Select, Dialog, DropdownMenu, Tooltip, Badge base, Skeleton, Sonner toast, Checkbox, Label, Table). Do not rebuild them. Wrap them only to apply our design (for example StatusBadge).
Server Components by default. Add "use client" only on the smallest interactive file (forms, filters, dialogs, replay button).
No styling decisions. Tokens and recipes from DESIGN_SYSTEM.md only.
3. Composition rule: pass children, do not import children into parents

A parent component must not import its own child content. Containers receive content through children or named slot props. Only the page file (the composition root) imports and wires components together.

tsx
// WRONG: DataCard imports EventsTable itself, so it can never be reused
function DataCard() { return <Card><EventsTable /></Card>; }

// RIGHT: the container is generic, the page decides what goes inside
// app/(app)/events/page.tsx
<PageHeader title="Events" />
<Card className="p-0">
  <EventsTable rows={rows} />
</Card>
Generic containers: AppShell, Card, PageHeader (with actions slot), DataTable shell, ConfirmDialog, SecretRevealDialog, EmptyState, FilterBar. They take children (and slots like actions, footer).
Feature components (EventsTable, EndpointForm) never import other feature components. They import only from components/ui, components/shared and their own feature folder.
Layouts (layout.tsx) take children. AppShell receives the sidebar and content as props or children, not by importing pages.
4. Lazy loading and code splitting

Route-level splitting is automatic. Add the rest like this:

next/dynamic for heavy or rarely used parts: JsonViewer, AttemptsTable, VerifySnippet, all dialogs (ConfirmDialog, SecretRevealDialog, create-endpoint modal, create-key modal). Load a dialog only when its trigger is clicked.
loading.tsx in every route folder, showing the skeleton for that page.
<Suspense fallback={<Skeleton…/>}> around any async section so the page shell shows instantly.
Import icons by name (import { Copy } from "lucide-react"), never import *.
No heavy libraries. If one seems needed, ask first.
tsx
// components/shared/json-viewer-lazy.tsx
// Loads the JSON viewer only on pages that show a payload.
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

export const JsonViewer = dynamic(() => import("./json-viewer"), {
  loading: () => <Skeleton className="h-40 w-full" />,
});
5. Folder structure
src/
├── app/
│   ├── layout.tsx                    # font + providers only
│   ├── globals.css
│   ├── (auth)/
│   │   ├── layout.tsx                # centered auth card layout
│   │   ├── login/{page.tsx, loading.tsx}
│   │   └── signup/page.tsx
│   └── (app)/
│       ├── layout.tsx                # AppShell with children
│       ├── page.tsx                  # Overview
│       ├── events/{page.tsx, loading.tsx, [id]/{page.tsx, loading.tsx}}
│       ├── dead-letters/{page.tsx, loading.tsx}
│       ├── endpoints/{page.tsx, loading.tsx, [id]/page.tsx}
│       └── api-keys/{page.tsx, loading.tsx}
├── components/
│   ├── ui/                           # shadcn, generated, do not edit logic
│   ├── layout/                       # app-shell, sidebar, page-header, topbar
│   └── shared/                       # status-badge, empty-state, error-state,
│                                     # confirm-dialog, secret-reveal-dialog,
│                                     # copy-button, relative-time, json-viewer,
│                                     # data-table-shell, filter-bar, form-field
├── features/                         # one folder per page area
│   ├── events/
│   │   ├── components/               # events-table, event-header, deliveries-list,
│   │   │                             # attempts-table, replay-button, events-filters
│   │   ├── api.ts                    # dummy data functions (swapped for real API later)
│   │   └── types.ts
│   ├── endpoints/   (components/, api.ts, schema.ts, types.ts)
│   ├── api-keys/    (components/, api.ts, schema.ts, types.ts)
│   ├── dead-letters/(components/, api.ts)
│   ├── overview/    (components/, api.ts)
│   └── auth/        (components/, schema.ts)
├── mocks/                            # the dummy database, see section 6
│   ├── data/{tenants.ts, endpoints.ts, events.ts, deliveries.ts, attempts.ts, api-keys.ts}
│   ├── seed.ts                       # builds everything once
│   └── utils.ts                      # delay(), mock-state switch
├── lib/
│   ├── format.ts                     # date, duration, status label helpers
│   ├── status.ts                     # delivery → label/color mapping (single place)
│   └── utils.ts                      # cn() from shadcn
└── types/db.ts                       # row types copied from the SQL schema

Rules for this structure:

app/** files are thin: fetch, compose, render. No business logic, no big JSX.
A feature folder is self-contained. Cross-feature sharing goes through components/shared or lib.
Components never import from mocks/. Only features/*/api.ts does.
Use the @/ path alias for imports. Name files in kebab-case.
6. Dummy data (from the SQL schema)

types/db.ts mirrors the tables, with the same snake_case column names, so the real API can replace the mocks without touching components:

Tenant, User, ApiKey, Endpoint, Event, Delivery, DeliveryAttempt. Use string for uuid and ISO strings for timestamptz. Statuses are literal unions: delivery 'pending' | 'in_progress' | 'succeeded' | 'dead', endpoint 'active' | 'disabled'.

Seed contents (deterministic, no random values, so screenshots are stable):

Table	Rows	Notes
endpoints	6	5 active, 1 disabled. One with a 180 character URL. One with no description.
api_keys	4	3 active, 1 revoked (hidden in UI). key_prefix like hr_live_a1b2. One with last_used_at = null.
events	60	Types like order.created, invoice.paid, user.signup. One with a very long type name. One with <script>alert(1)</script> inside the payload. Spread over the last 10 days.
deliveries	about 70	At least 6 of each: Queued (pending, attempts 0), Retrying (pending, attempts > 0, future next_attempt_at), Sending (in_progress), Delivered (succeeded), Failed (dead). A few is_replay = true.
delivery_attempts	1 to 8 per delivery	Mix of response_status 200, 500, 404, timeouts (error_type = "timeout"), and a long response_body_snippet. Attempt count must match attempt_count.

Derived UI data that is not a column: endpoint URL on the events list (join by endpoint_id), "latest delivery status" per event, dead_total for the sidebar badge, the Overview numbers (count from the seed, do not hardcode).

Access layer (features/*/api.ts): async functions with the same shape as the real API, so we swap later.

ts
// features/events/api.ts
// Dummy data access for events. Replace the body with the axios client later; keep the signatures.
export async function listEvents(params: { status?: string; endpointId?: string; cursor?: string }) { /* … */ }
export async function getEvent(id: string) { /* … */ }
export async function replayEvent(id: string) { /* adds a new pending delivery with is_replay = true */ }
Every function awaits delay(400) from mocks/utils.ts so loading states are visible.
Lists return { items, next_cursor } and page by 20 (so "Load more" is real).
Mutations (create endpoint, rotate secret, create/revoke key, replay, disable) change the in-memory seed so the UI reacts. Resets on server restart. That is fine.
State switch for review: ?mock=empty, ?mock=error, ?mock=slow in the URL make the api functions return an empty list, throw, or wait 3 seconds. This is how every state gets screenshotted.
Secrets shown once in dialogs are fake strings (whsec_demo…, hr_live_demo…).
7. Shared components to build first (HR-035)

Build these, show them on a /dev/ui page in every state, screenshot it, review, then continue.

AppShell, Sidebar (active item + dead-letter badge), PageHeader, StatusBadge, EmptyState, ErrorState, ConfirmDialog, SecretRevealDialog, CopyButton, RelativeTime, JsonViewer, FilterBar, FormField, DataTableShell, toasts (shadcn Sonner).

/dev/ui must be removed or blocked in production builds.

8. Page requirements (UI only)

Follow FRONTEND_SPECIFICATION.md section 4 for details. Summary:

Login / Signup: React Hook Form + Zod (email format, password 10 to 128, org name on signup). Inline field errors. Dummy submit: wait 600ms then go to /events. A demo email taken@example.com shows email_taken under the field; password wrong-password shows "Email or password is wrong."
Events list: table (type, endpoint URL truncated, status badge, attempts, created), status and endpoint filters stored in the URL, "Load more", refresh button, empty state with copyable curl, row click to detail.
Event detail: header with copyable id, payload viewer (text only), deliveries list with 3 / 8 attempts and next attempt time, attempts table (expandable snippet), Replay button with confirmation. Replay is disabled with a tooltip when a delivery is pending or in_progress, or the endpoint is disabled. After replay a new delivery shows up. Simulate "auto refresh": an active delivery in the seed flips to succeeded about 8 seconds after the page opens (simple client timer, dummy only).
Dead letters: only dead deliveries, last error, attempts, Replay with confirm and toast, row leaves the list.
Endpoints: table, "Add endpoint" modal (URL must start with https://, server-style error reason for http://localhost), then SecretRevealDialog that cannot close until "I have saved this secret" is ticked. Limit message at 20 endpoints.
Endpoint detail: edit form, enable/disable with confirmation, rotate secret with confirmation then reveal dialog, "Verify signatures" snippet with copy. The secret is never shown on the page.
API keys: table (name, prefix, created, last used), create modal then reveal dialog, revoke with confirmation. Limit message at 10 active keys.
Overview: five cards from the seed, sidebar dead-letter badge from the same number.
9. Build order and checkpoints
Project setup: globals.css, font, eslint rules, folder skeleton, types/db.ts, mocks and seed.ts.
Shared components + /dev/ui page. Checkpoint: screenshot, human review.
App shell + Events list. Checkpoint: screenshot of all four states, human review. This page becomes the pattern for the rest.
Event detail + replay, Dead letters.
Endpoints list + create, Endpoint detail.
API keys.
Auth pages.
Overview.

Do one step at a time. Do not start the next step before the screenshot of the current one is reviewed.

10. Definition of done (per page)
[ ] File starts with its explanatory comment. No file over about 120 lines.
[ ] Composition rule followed: containers take children, only the page wires components.
[ ] Heavy parts and dialogs are lazy loaded. loading.tsx exists.
[ ] Loading, empty, error and data states are reachable with ?mock=…, plus the long-text row.
[ ] Screenshot at 1440x900 taken, opened and checked against the UI_RULES.md checklist.
[ ] No lint errors, no TypeScript errors, no console errors in the browser.
[ ] Payloads, errors and snippets render as text (the <script> payload shows literally).
[ ] Nothing secret kept in state after a dialog closes.


11. Phase 2: real data, page by page

Phase 1 gave us the shell, tokens, shared components, mocks and pages. Phase 2 makes each page real one page at a time: wire real data, then improve the page with its real content and actions.

11.1 Hard rules (do not break the current structure)
Reuse, do not recreate. Before creating any file or component, search components/, features/ and lib/. If it exists, import it. Never create a second Button, Card, StatusBadge, dialog, etc.
Change only what the current page needs. No refactors of other pages. No renaming or moving existing files. No new design decisions (tokens and UI_RULES.md still apply).
Keep the same folder structure from section 5. New files are allowed only in the places listed in 11.2.
Keep features/*/api.ts function names and return shapes. Replace the dummy body with an axios call. Components and pages must not need changes for that swap.
Keep every phase 1 rule: comment at the top of each file, small files, children composition, lazy loading, plain-text rendering, no secrets kept in state.
11.2 New files for phase 2 (create once, in step 0)
src/lib/api.ts              # axios instance + ApiError (the only place that imports axios)
src/lib/query-client.ts     # QueryClient defaults + global 401 handling
src/lib/query-keys.ts       # query key factory (keys from FRONTEND_SPECIFICATION section 5)
src/components/providers.tsx# "use client", wraps children in QueryClientProvider
src/features/<name>/hooks/  # use-<thing>.ts hooks, one hook per file
lib/api.ts: base URL /api, withCredentials: true, response interceptor turns every error into ApiError { status, code, message, details, retryAfter }.
lib/query-client.ts: staleTime 30s, no retry on 4xx, retry once on 5xx or network error, refetchOnWindowFocus: true. A 401 clears the cache and redirects to /login.
providers.tsx is used once, in app/layout.tsx, and receives children.

11.3 Data rules
Components never call axios. Flow: component → hook (features/x/hooks) → features/x/api.ts → lib/api.ts.
Query keys come only from lib/query-keys.ts.
Lists use useInfiniteQuery with next_cursor. Filters live in the URL, and the query key includes them. Use placeholderData: keepPreviousData so tables do not flash empty.
Mutations invalidate only the keys listed in the spec (for example replay: ["event", id], ["events"], ["deliveries"], ["stats"]). Use isPending to disable the button.
Polling uses a refetchInterval function: 5000 only while a delivery is pending or in_progress, else false.
Error mapping follows the table in FRONTEND_SPECIFICATION.md section 5. Do not invent new error messages.
Delete the dummy body, the seed usage and the ?mock= switch for a page only after that page works with the real API. Leave /dev/ui untouched.
11.4 Rerender and performance rules
Keep state as local as possible. Filter inputs, dialog open state and form state live in the smallest component that needs them.
Row components (EventRow, EndpointRow, etc.) are wrapped in React.memo and receive primitive props or stable objects. No inline object or arrow-function props on memoized children (use useCallback only for those).
Table column definitions and static options are declared outside the component.
Use select in useQuery to pass a component only the data it needs.
Stable key = row id, never the array index.
Prefetch the detail query on row hover (queryClient.prefetchQuery). Lazy load dialogs and viewers as in section 4.
Do not put server data in useState. Read it from the query hook.
Check with React DevTools Profiler once per page: typing in a filter or opening a dialog must not rerender the table rows.
11.5 Page order
#	Page	Why this order
0	Foundation (11.2)	Everything depends on it
1	Auth: /login, /signup, GET /v1/auth/me, route guard, logout	No other call works without a session
2	Endpoints: list, create, detail, edit, disable, rotate secret	An event needs an endpoint
3	API keys: list, create, revoke	Needed to send events from outside
4	Events list	Needs endpoints for the filter
5	Event detail + replay	Delivery list, attempts, polling
6	Dead letters	Reuses replay
7	Overview + sidebar badge (GET /v1/stats)	Last, it only summarizes the rest
11.6 Per-page workflow
Read the backend contract for the page (BACKEND_SPECIFICATION.md, FRONTEND_SPECIFICATION.md section 4).
Write the api function body (axios) and the hooks.
Switch the page to the hooks. Check all four states against the real API.
Redesign the page content only where real data needs it: real columns, real actions, real empty text. No restyling.
Apply the rerender rules (11.4).
Run tsc and lint once, screenshot once, report. Stop for review before the next page.
11.7 Agent work rules
Batch edits. Do not re-read files already read. Do not print whole files.
Do not run npm run build, npm install (unless a package is named in the task), git commands or repeated lint/tsc.
One page per task. Do not start the next page without approval.
11.8 Definition of done (Phase 2 page)
[ ] No import of axios outside lib/api.ts. No import from mocks/ in this page's path.
[ ] Loading, empty, error, data states work against the real API.
[ ] Mutations disable their button while pending and invalidate the right keys.
[ ] Rerender check done (11.4). Filter typing does not rerender rows.
[ ] Existing components reused. No duplicates created. No unrelated files changed.
[ ] tsc and lint pass. Screenshot reviewed.