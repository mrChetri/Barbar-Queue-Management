# Page Design: Barber Dashboard (`/dashboard`)

> Inherits all visual tokens and rules from `design/MASTER.md`; overrides only layout, section structure, and page-specific states below.

## Purpose & Inspiration

One-handed daily control center modeled on the **left + right reference screens**: curved cyan ocean top header, prominent **Now Serving** card + huge one-thumb **Next** pill CTA, and a **vertical timeline waiting list** with glowing dots and frosted ticket cards.

## Layout & Responsive Grid

- **Mobile (`< 1024px`):** Single `max-w-md` column built for one-handed thumb use (primary **Next** button sits comfortably in the lower-upper thumb zone right under **Now Serving**).
- **Tablet / Desktop (`>= 1024px`):** Clean 2-column glass grid (`max-w-4xl`, `grid-cols-12`, `gap-6`):
  - **Left column (`col-span-5`):** Header controls (`isOpen` + QR pill), **Now Serving** card, primary **Next** CTA, **Add Walk-in** button, and Today's Counts.
  - **Right column (`col-span-7`):** **Waiting List Timeline** card stack.

## Section-by-Section Breakdown

1. **Top Curved Ocean Bar:**
   - Left: Barber name (`"Imran's Chair"`) + Clerk `<UserButton />` avatar.
   - Right controls (`gap-2`, `min-h-11` targets):
     - **Open / Closed Pill Toggle (`isOpen`):** Emerald `"Open"` vs Coral `"Closed"` switch (calls `toggleQueueOpenAction`).
     - **QR Code Outlined Pill:** Opens full-screen/modal `shadcn/ui` `Dialog` displaying the `qrcode.react` SVG, copyable `/q/[joinSlug]` URL, and **`Regenerate QR`** (triggers confirmation `AlertDialog` warning that old QR posters stop working immediately).
2. **Now Serving Card (Glass Elevated Card):**
   - Shows currently `SERVING` customer name, `"In chair · X min"` live `tabular-nums` counter, and a small `Remove` glass pill (opens confirm `AlertDialog`; marks `REMOVED` without affecting average).
   - When nobody is in the chair: calm empty card (*"Chair is empty — ready for the next customer"*).
3. **Primary Next CTA (`min-h-14` / `56px`, Full-Width White Pill):**
   - Label adapts cleanly:
     - Someone `SERVING` + waiting list non-empty -> **`"Next Customer"`**
     - Nobody `SERVING` + waiting list non-empty -> **`"Call First Customer"`**
     - Someone `SERVING` + waiting list empty -> **`"Finish Current Customer"`**
     - Nobody `SERVING` + waiting list empty -> Disabled muted pill (`"No One Waiting"`)
   - Disables immediately while `nextCustomerAction` is in flight to block double-taps.
4. **Add Walk-in Secondary Action:**
   - **Secondary Gold Pill (`min-h-12`, full width):** `"Add Walk-in"` -> opens compact `shadcn/ui` `Dialog` / inline drawer with autofocused name input (`1–40` chars) and White Pill `"Add to Back of Line"`.
5. **Waiting List Vertical Timeline (Left Screenshot "Active Predictions" Timeline):**
   - Section title `"Waiting Line (N)"` + animated Framer Motion (`layout`) list connected by a subtle vertical dashed line with circular cyan/gold timeline dots.
   - Each glass row card displays:
     - Position badge (`#1`, `#2`, ...) + Customer name + `Walk-in` badge (if `source === WALK_IN`).
     - `"Waiting X min"` timestamp.
     - Small `Remove` pill (`min-h-11`, opens confirm `AlertDialog` -> `removeTicketAction`).
6. **Today's Counts Bar (Bottom Glass Pill Card):**
   - Two compact metrics: **`Served today`** and **`Waiting now`**, plus learned pace (`"Avg ~18 min"`).

## Required UX States

- **First sign-in:** Auto-provisioned `Barber` + `Queue` loads seamlessly with `isOpen = true` and ready QR code.
- **Empty queue (no `SERVING`, no `WAITING`):** Calm empty timeline card: *"No one waiting right now. Share your QR code or add a walk-in."*
- **Loading / error:** Skeleton cards on load; non-destructive toast/banner on action error with retry.
- **Polling sync:** Refreshes every 30s (and immediately after any mutation or tab focus) so self-joins appear automatically.

## Page Acceptance Checks

- Every interactive target (`isOpen`, `QR`, `Next`, `Add Walk-in`, `Remove`) is `>= 44×44px` (`48px+` for primary CTAs) with `>= 8px` gaps.
- Double-tapping **`Next Customer`** cannot skip a customer or create two `SERVING` rows.
- Removing a `WAITING` or `SERVING` customer requires confirmation in an accessible `AlertDialog`.
