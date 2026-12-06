# Page Design: Live Ticket (`/t/[ticketCode]`)

> Inherits all visual tokens and rules from `design/MASTER.md`; overrides only layout, section structure, and page-specific states below.

## Purpose & Inspiration

Customer's live waiting screen modeled on the **right + middle reference screens**: large position & wait readout, animated queue progress bar (`"80% completed"` style), and glowing status celebration banner (`"Congratulations / It's your turn!"`), updated via 30-second Page Visibility polling.

## Layout & Responsive Grid

- **Viewport container:** Centered `max-w-md` (`448px`) single-column glass screen with `aria-live="polite"` on the live position & banner region.

## Section-by-Section Breakdown

1. **Top Header:**
   - Barber name + optional Shop name badge.
   - Customer's name chip (`"Ticket for Ravi"`) + live connection indicator dot (glowing emerald when online, amber `"Reconnecting..."` when offline).
2. **Hero Position & Wait Card (Glass Elevated Card):**
   - Giant `Nunito` position headline: `"You're 3rd"` (when `WAITING` at position `>= 2`), `"You're Next"` (position `1`), or `"It's Your Turn"` (`SERVING`).
   - Estimated wait readout right beside/below: `"about 25 minutes"` (or `"You're next"` when `0` minutes).
3. **Animated Queue Progress Bar (Right Screenshot Progress Bar):**
   - Visualizes closeness to the chair (e.g., filled proportionally as spots ahead drop to `0`, reaching `100%` gold fill when `SERVING` or next).
   - Label row above track: `"Queue Progress"` on left, `"1st in line"` / `"3rd in line"` on right.
4. **Status Banner Card (Right Screenshot "Congratulations" Glow Card):**
   - **When `position === 1` (`WAITING`):** Elevated cyan-glow glass card: *"You're next — get ready!"*
   - **When `SERVING`:** Bright gold-rimmed celebration glass card: *"It's your turn! Head to the chair."*
5. **Subtle Footer Actions:**
   - Muted text: *"This page updates automatically"* (polls every 30s while visible; refreshes immediately when returning to tab).
   - Small outlined glass link: `"Join another person"` -> routes to `/q/[joinSlug]?new=1` so a parent/friend can add someone else from the same phone without overwriting/blocking.
   - *(No "Leave queue" button in v1 — barber-only removal.)*

## Required UX States

- **Waiting (`position >= 2`):** Shows `"You're Nth"` + `"about X minutes"` + animated progress bar.
- **Next (`position === 1`):** Cyan glow banner `"You're next — get ready!"` + remaining chair wait (or `"You're next"` if chair is empty).
- **Called (`SERVING`):** Gold celebration card `"It's your turn!"`, progress bar at `100%`.
- **Done (`DONE`):** Clears `ticketCode` from `localStorage` and shows calm completion glass card: *"Thanks for visiting!"* + link back to `/q/[joinSlug]`.
- **Removed (`REMOVED`):** Clears `ticketCode` from `localStorage` and shows clear neutral card: *"You were removed from the queue."* + link back to `/q/[joinSlug]`.
- **Invalid ticket code:** Centered glass card: *"We couldn't find this ticket."*
- **Offline / poll failure:** Keeps last known position and wait values visible; shows subtle amber pill `"Reconnecting..."` instead of wiping the screen.

## Page Acceptance Checks

- Status banner (`You're next` / `It's your turn`) is immediately readable at arm's length without scrolling.
- Polling pauses when `document.visibilityState === "hidden"` and triggers an immediate refresh on `visibilitychange` back to visible.
- `DONE` and `REMOVED` states clear the saved `localStorage` key for that queue.
