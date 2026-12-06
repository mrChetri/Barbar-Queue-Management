# Page Design: Shop Storefront (`/s/[shopSlug]`)

> Inherits all visual tokens and rules from `design/MASTER.md`; overrides only layout, section structure, and page-specific states below.

## Purpose & Inspiration

Optional public directory for shops with multiple barbers, modeled on the **left + right reference screens**: curved ocean top header showing the `Shop` name, followed by a clean vertical list of frosted glass barber cards that link directly into each barber's `/q/[joinSlug]`.

## Layout & Responsive Grid

- **Viewport container:** Centered `max-w-md` (`448px`) single-column mobile-first layout over the deep ocean backdrop.

## Section-by-Section Breakdown

1. **Curved Ocean Shop Header:**
   - Floating glass shop badge (`Store` / `Scissors` Lucide icon).
   - Bold `Nunito` Shop name (`"Fade King Barber Shop"`).
   - Subtitle: *"Choose a barber to join their live line."*
2. **Barber Glass Card Stack:**
   - Each barber in the shop renders as an interactive frosted glass card (`rounded-2xl p-4`):
     - Left: Barber name + status pill (`Open` emerald vs `Closed` coral).
     - Middle/Bottom: `"X waiting · about Y min"` (or `"No wait"`).
     - Right: **White Pill `"Join"`** (or muted `"Closed"` pill when `isOpen = false`), linking directly to `/q/[joinSlug]`.

## Required UX States

- **Shop has 0 barbers:** Empty glass card: *"No barbers are listed in this shop yet."*
- **Invalid `shopSlug`:** Centered glass card: *"We couldn't find this shop."*
- **Loading:** Skeleton glass rows matching card height.

## Page Acceptance Checks

- Tapping anywhere on an open barber's card (or its `Join` pill) routes cleanly to `/q/[joinSlug]`.
- Cards remain single-column and overflow-free at `375px` width.
