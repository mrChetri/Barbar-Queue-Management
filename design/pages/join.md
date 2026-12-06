# Page Design: Customer Join (`/q/[joinSlug]`)

> Inherits all visual tokens and rules from `design/MASTER.md`; overrides only layout, section structure, and page-specific states below.

## Purpose & Inspiration

Fast under-15-second QR join screen modeled on the **middle + left reference screens**: curved cyan ocean top header with floating barber glass emblem, dark frosted sheet below with live queue wait summary, name field, and one large White pill CTA.

## Layout & Responsive Grid

- **Viewport container:** Centered `max-w-md` (`448px`) mobile-first column, zero top nav bar clutter.
- **Two-layer visual split (Left Screenshot Pattern):**
  - Top curved cyan ocean banner (`--bg-hero-start` -> `--bg-hero-end`) with floating barber glass emblem and barber/shop name.
  - Overlapping dark frosted ocean sheet (`rounded-t-3xl bg-[#091E2E]/95`) holding the live queue card and join form.

## Section-by-Section Breakdown

1. **Curved Ocean Header:**
   - Floating `72px` glowing glass barber emblem (`Scissors` icon).
   - Shop name eyebrow (when `Shop` is linked) + bold `Nunito` Barber Name (`"Imran's Queue"`).
   - Open/Closed status pill (`Open Now` in emerald glass, or `Closed` in coral glass).
2. **Live Queue Summary Glass Card:**
   - Two balanced stat columns inside a frosted glass card:
     - **People Waiting:** e.g. `3 waiting` (or `0` when empty).
     - **Estimated Wait:** e.g. `about 35 min` (or `No wait — you're next`).
3. **Saved Active Ticket Banner (`localStorage`, conditional):**
   - If `localStorage` holds an active (`WAITING` or `SERVING`) `ticketCode` for this queue, auto-redirect to `/t/[ticketCode]` — unless the customer arrived via `?new=1` (`"Join another person"`).
   - When `?new=1` is active, show a compact glass note at the top: *"Joining another person — your existing ticket stays active."*
4. **Join Form:**
   - Visible `DM Sans` label: `"Your name"` (`1–40` chars, trimmed).
   - Rounded pill text input (`min-h-12`, `text-base`, frosted dark fill, cyan focus ring).
   - Inline Zod validation error directly below the input if empty or invalid on submit.
   - **Primary White Pill (`min-h-13` / `52px`, full width):** `"Join Queue"`. Disabled until a trimmed non-empty name is entered, and disabled with spinner while `joinQueueAction` is in flight.

## Required UX States

- **Loading:** Frosted skeleton shimmer for header stats and button inside the same layout height (no layout shift).
- **Empty queue:** Summary card highlights `"No one waiting — you'll be next."`
- **Queue closed (`isOpen = false`):** Hide/disable the join form and show a frosted notice card: *"This queue isn't taking customers right now."*
- **Invalid or regenerated `joinSlug`:** Full frosted card: *"This code is no longer valid. Ask the barber for the new one."*
- **Network / Server error:** Friendly inline glass error card with an Outlined Gold/White **`Retry`** pill button.

## Page Acceptance Checks

- Customer can read wait estimate, type a name, and tap **`Join Queue`** on a `375px` screen without zooming or scrolling past bloat.
- Double-tapping **`Join Queue`** never submits twice.
- Returning to `/q/[joinSlug]` while holding an active ticket in `localStorage` redirects to `/t/[ticketCode]` cleanly.
