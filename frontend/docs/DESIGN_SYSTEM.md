# Hookrelay Design System

Reference: the finance dashboard screenshot (`docs/ui-reference.png`). Mood: light, airy, soft gray page, white rounded cards, lime-green accent, near-black primary buttons, lots of whitespace, small muted labels above big numbers.

> Values below were estimated from the screenshot. Confirm them once with a color picker and update `globals.css`. After that, **this file and `globals.css` are the only source of truth.**

## 1. Color tokens

Light mode only. Names are what you use in classes (`bg-card`, `text-muted-foreground`, `border-border`).

| Token | Hex | Use |
|---|---|---|
| `background` | `#F4F4F2` | Page background behind cards |
| `foreground` | `#111111` | Main text, icons |
| `card` | `#FFFFFF` | Cards, sidebar, topbar, dialogs |
| `muted` | `#F0F0ED` | Subtle fills: table header, skeleton, selected row |
| `muted-foreground` | `#8A8A85` | Labels, captions, secondary text |
| `border` | `#E9E9E6` | Card borders, dividers |
| `input` | `#E2E2DE` | Input borders |
| `primary` | `#111111` | Primary button (dark, like "Upgrade now") |
| `primary-foreground` | `#FFFFFF` | Text on primary |
| `secondary` | `#F0F0ED` | Secondary button fill |
| `accent` | `#F0F0ED` | Hover fill for menu items and ghost buttons |
| `brand` | `#9BCB3B` | Lime accent: active sidebar marker, progress, highlights |
| `brand-soft` | `#EAF4D3` | Soft lime background |
| `ring` | `#111111` | Focus ring |
| `destructive` | `#E5484D` | Destructive button fill |

**Status pairs** (text color + soft background, used by `StatusBadge`, alerts and toasts):

| Token | Text | Soft bg | Maps to |
|---|---|---|---|
| `success` | `#3F7D1E` | `#E6F3D4` | Delivered, Active |
| `warning` | `#8A6A00` | `#FBF3C4` | Retrying |
| `info` | `#2F5FB8` | `#E3ECFB` | Sending |
| `danger` | `#B42318` | `#FDE4E1` | Failed |
| `neutral` | `#5F5F5A` | `#EFEFEC` | Queued, Disabled |

Usage: `bg-success-soft text-success`.

**Rules:** lime (`brand`) is a highlight, never a large fill and never text on white (low contrast). Text on lime is always `foreground`. Primary buttons are dark, not lime.

## 2. Typography

Font: **Mona Sans**, one family only, loaded with `next/font`. Weights: 400, 500, 600.

| Style | Size / line height | Weight | Color | Use |
|---|---|---|---|---|
| Page title | 24 / 32 | 600 | foreground | `PageHeader` title |
| Big number | 32 / 40 | 600 | foreground | Overview cards |
| Card title | 16 / 24 | 500 | foreground | Card headings |
| Body | 14 / 20 | 400 | foreground | Table cells, forms, paragraphs |
| Label | 14 / 20 | 400 | muted-foreground | Form labels, "Balance overview" style subtitles, table headers |
| Caption | 12 / 16 | 400 | muted-foreground | Timestamps, helper text |

Tailwind mapping: 24 = `text-2xl`, 32 = `text-3xl`, 16 = `text-base`, 14 = `text-sm`, 12 = `text-xs`. Label and body share a size; they differ by color only.
Numbers in tables and cards use `tabular-nums`. IDs, URLs, payloads and signatures use `font-mono text-xs`.

## 3. Spacing, radius, elevation

- Spacing scale (Tailwind units only): 1, 2, 3, 4, 5, 6, 8, 10, 12.
- **Card padding: `p-6` (24px).** Gap between cards: `gap-4` (16px). Page padding: `p-6`.
- Gap between a label and its value: `gap-1`. Between form fields: `gap-4`. Between title and card content: `gap-5`.
- Radius: cards and dialogs `rounded-xl` (16px); buttons, inputs, selects `rounded-md` (10px); badges and avatars `rounded-full`; small chips `rounded-sm` (8px).
- Elevation: **cards have none.** Popovers, dropdowns and dialogs use `shadow-lg`. Nothing else has a shadow.
- Borders: 1px `border-border`, only where separation is needed. Cards usually have none because the page background already separates them.

## 4. App shell

```
┌──────────┬────────────────────────────────────────────┐
│ Sidebar  │ Topbar (64px): page-level actions, user    │
│ 224px    ├────────────────────────────────────────────┤
│ white    │ Content: bg-background, p-6                │
│          │   max-w-[1280px] is NOT allowed → use      │
│          │   max-w-7xl, centered                      │
└──────────┴────────────────────────────────────────────┘
```

- Sidebar: `bg-card`, fixed 224px (`w-56`), full height. Logo at top (24px padding). Items are 40px high, `rounded-md`, 12px horizontal padding, icon 20px + 12px gap + label 14px/500.
- Active item: `bg-muted` fill, `text-foreground`, 3px `brand` bar on the left. Inactive: `text-muted-foreground`, hover `bg-accent`.
- Dead Letters count badge: `bg-danger-soft text-danger`, `rounded-full`, caption size.
- Bottom of sidebar: user email (caption, truncated) and Logout (ghost button).
- Topbar: `bg-card`, height `h-16`, bottom border. Holds only what the page needs. Do not add search, notifications or avatars that have no feature.

## 5. Components

**Card**: `bg-card rounded-xl p-6`. Header row: title (card title) left, optional action right. Optional subtitle under the title in label style.

**Button** (shadcn, restyled by tokens). Height 40 (`h-10`), `rounded-md`, 14px/500, horizontal padding 16.
- `default` = primary (dark). One per view.
- `secondary` = muted fill. `outline` = white with `border-input`. `ghost` = no fill, `hover:bg-accent`. `destructive` = red fill, only inside `ConfirmDialog`.
- Small variant: `h-8`, used inside tables (Replay, Revoke).
- Loading: spinner replaces the left icon, button disabled.

**Input / Select**: `h-10`, `rounded-md`, `border-input`, `bg-card`, 14px, placeholder `muted-foreground`. Error: `border-danger` and a caption-size `text-danger` message under the field.

**StatusBadge**: `rounded-full`, `px-2.5 py-0.5`, caption size, weight 500, with a 6px dot in the same text color. Always has the label text.

| Label | Classes |
|---|---|
| Queued | `bg-neutral-soft text-neutral` |
| Retrying | `bg-warning-soft text-warning` |
| Sending | `bg-info-soft text-info` |
| Delivered | `bg-success-soft text-success` |
| Failed | `bg-danger-soft text-danger` |
| Active | `bg-success-soft text-success` |
| Disabled | `bg-neutral-soft text-neutral` |

**DataTable** (inside a Card with `p-0`, content padded):
- Header row: `h-10`, label style, no uppercase, `bg-muted` is NOT used; just a bottom border.
- Body rows: `h-12` (fixed), body text, bottom border `border-border`, last row none. Hover `bg-muted`. Clickable rows show `cursor-pointer`.
- Cell padding: `px-6` on first and last cells, `px-3` between. Numbers right-aligned.
- Footer: centered "Load more" secondary button with `py-4`.

**Skeleton**: `bg-muted rounded-md animate-pulse`, same height as the content it replaces.

**EmptyState**: centered inside the card, 40px muted icon, card-title text, label-style description, one button. Padding `py-12`.

**ErrorState**: same layout as EmptyState, with the message and a "Retry" secondary button.

**Dialogs** (`ConfirmDialog`, `SecretRevealDialog`): `bg-card rounded-xl p-6 shadow-lg`, width `max-w-md`, title card-title, description label, footer buttons right-aligned with `gap-2`. Overlay `bg-foreground/40`.

**Toast**: bottom right, `bg-card rounded-md shadow-lg`, 14px, left icon in a status color. Auto-dismiss 4 seconds. Errors stay until closed.

**JsonViewer / code blocks**: `bg-muted rounded-md p-4`, `font-mono text-xs`, `max-h-80 overflow-auto`, text only.

## 6. Page recipes

**List page (Events, Dead Letters, Endpoints, API Keys)**
```
PageHeader (title 24/600, description label, primary action right)
FilterBar (inside a Card, p-4, only on Events and Dead Letters)
Card p-0 → DataTable
```
Vertical gap between blocks: `gap-4`. Header to first block: `gap-6`.

**Detail page (Event, Endpoint)**
```
PageHeader with back link and copyable id
Grid: left 2/3 main content cards, right 1/3 meta card (lg:grid-cols-3, gap-4)
```

**Overview cards (P2)**: five cards in a row (`grid-cols-5 gap-4`), each with a label on top (label style), then the big number. No icons, no charts.

**Auth pages**: centered single Card `max-w-sm p-8` on `bg-background`, logo above, one primary button full width, a link to the other page below the button.

## 7. Content rules

- Sentence case everywhere ("Add endpoint", not "Add Endpoint").
- Button labels are verbs ("Replay", "Create key"). Empty states say what to do next.
- Dates use `RelativeTime`; the tooltip shows full UTC time.
- Truncate URLs in tables with an ellipsis (`truncate max-w-xs`) and show the full URL in a tooltip.

## 8. Font setup (`app/layout.tsx`)

```tsx
import { Mona_Sans } from "next/font/google";

const mona = Mona_Sans({ subsets: ["latin"], variable: "--font-mona", display: "swap" });

// <html lang="en" className={mona.variable}><body className="font-sans bg-background text-foreground">
```
If `Mona_Sans` is not available in your Next.js version, download the font files and use `next/font/local` with the same `--font-mona` variable.
