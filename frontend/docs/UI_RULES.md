# UI Rules (read this first, every UI task)

You are building the Hookrelay dashboard. You cannot judge visuals by feel, so **you do not make visual decisions**. The design is already decided in `docs/DESIGN_SYSTEM.md`. Your job is to assemble it.

Read in this order before touching any UI file:
1. This file
2. `docs/DESIGN_SYSTEM.md`
3. `docs/FRONTEND_SPECIFICATION.md` and the ticket you are working on

If a rule here conflicts with your instinct, the rule wins. If a rule is missing, **ask**. Do not invent.

---

## 1. Hard bans (lint enforces most of these)

- No hex, rgb, hsl or oklch values in `.tsx` files. Colors come from tokens only.
- No raw palette classes (`bg-blue-500`, `text-gray-600`, `bg-white`, `text-black`). They do not exist.
- No arbitrary Tailwind values (`w-[413px]`, `bg-[#fff]`, `mt-[7px]`).
- No inline `style={{}}` (exception: a computed width on a progress bar).
- No gradients, glows, blur effects, glassmorphism or neon.
- No box shadows on cards. Shadows only on popovers, menus and dialogs.
- No emojis as icons. Icons come only from `lucide-react`, size 16 (or 20 in the sidebar), stroke 1.75.
- No new fonts. No font sizes outside the scale in the design system.
- No new colors, even "just one accent".
- No `dangerouslySetInnerHTML`. Payloads, errors and snippets render as plain text.
- No dark mode, no animations beyond the allowed list (section 4).
- No new component if a shadcn or shared component already does the job. Search `components/` first.

## 2. Allowed building blocks

- Layout: `AppShell`, `Sidebar`, `PageHeader`, `Card`, `DataTable`.
- Feedback: `StatusBadge`, `EmptyState`, `ErrorState`, `Toast`, `Skeleton`.
- Dialogs: `ConfirmDialog`, `SecretRevealDialog`.
- Everything else comes from `components/ui/` (shadcn), restyled only through tokens in `globals.css`.

Pages in `app/` may only **compose** these. A page never contains raw color, radius or spacing decisions beyond the layout recipes in the design system.

## 3. Every data view has four states

A list or detail view is not done until it has all of: **loading** (skeleton shaped like the final content), **empty** (message plus action), **error** (message plus Retry), **data**. Also test one row with a very long value (a 200 character URL, a long event type). It must truncate with an ellipsis and a tooltip, never break the layout.

## 4. Motion

Allowed: 150ms color/opacity transitions on hover and focus, dialog fade, skeleton pulse, button spinner. Nothing else.

## 5. Working method (mandatory order)

1. **Fixtures first.** Build the page with fixture data covering `loading`, `empty`, `error`, `data` and `data-long-text`. No API calls yet.
2. **Look at it.** Run the Playwright screenshot for the page at 1440x900 and **open the image**. Compare it with the checklist in section 7. Fix before continuing.
3. **Wire TanStack Query** only after the page is visually approved. Follow `docs/DATA_RULES.md` if it exists, else the spec section 5.
4. **Report** with the screenshot path and the checklist result. Never say "done" without a screenshot.

New shared component? Add it to `/dev/ui` showing every variant and state, then screenshot that page too.

## 6. Performance rules

- Pages and layouts are Server Components by default. Add `"use client"` only to the smallest interactive leaf.
- Load `JsonViewer` with `next/dynamic`. Do not import heavy libraries without asking (no date, chart or animation libraries).
- Use `next/font` for the font. Use `next/link` for navigation.
- Lists: paginate with "Load more". Never render more than 50 rows at once without asking.
- Memoize only when a measured re-render problem exists. Do not sprinkle `useMemo`.
- Tables: fixed row height so there is no layout shift when data arrives. Skeletons match that height.

## 7. Visual checklist (check against the screenshot)

- [ ] Page background is `background`, cards are `card` (white), nothing else behind content.
- [ ] Cards: radius `xl`, padding 24px, no shadow, 16px gap between cards.
- [ ] Only these text styles are used: page title, card title, big number, body, label, caption.
- [ ] Muted text is `muted-foreground`, not a lighter shade of foreground.
- [ ] One primary (dark) button per view at most. Others are secondary or ghost.
- [ ] Status shown through `StatusBadge` with a label, never color alone.
- [ ] Nothing touches the card edge: text has at least 24px from every card border.
- [ ] Alignment: numbers right-aligned in tables, text left-aligned, headers match their column.
- [ ] Long text truncates. Nothing overflows horizontally at 1024px width.
- [ ] Focus ring visible on every interactive element (tab through the page).
- [ ] No more than 3 font weights on screen (regular, medium, semibold).

## 8. When unsure

Copy the closest existing page. Events page is the reference for tables, Endpoints for forms and dialogs. Consistency beats cleverness.
