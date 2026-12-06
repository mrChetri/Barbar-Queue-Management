# Page Design: Landing (`/`)

> Inherits all visual tokens and rules from `design/MASTER.md`; overrides only layout, section structure, and page-specific states below.

## Purpose & Inspiration

Gamified mobile-first welcome page modeled directly on the **middle + right reference screens**: introduces the walk-in queue experience in a playful, visual way and routes barbers cleanly into Google Sign-In (`/dashboard`).

## Layout & Responsive Grid

- **Viewport container:** Centered `max-w-md` (`448px`) glass shell on all screen sizes, floating over the `--bg-abyss` midnight ocean gradient with soft radial cyan/gold ambient glow.
- **Scrollable single column** with generous vertical breathing room (`gap-5`, `px-4 py-6`).

## Section-by-Section Breakdown

1. **Top Utility Bar:**
   - Left: compact brand mark (`Scissors` glass badge + app title).
   - Right: live pill badge (`"Free · Zero App Download"` or `"Live Queue"` with glowing dot, styled like the coin/status pill in the middle screenshot).
2. **Hero Greeting & Glowing Emblem (Middle Screenshot Hero):**
   - Centered animated glowing glass barber orb (`88px` frosted circle, `Scissors` Lucide icon, pulsing cyan/gold halo).
   - Bold `Nunito` heading: *"Skip the Waiting Room Guesswork."*
   - Floating glass status pill directly underneath (matching `"Believe in your instincts"`): `"Scan QR · Join in 15 Seconds"`.
3. **Gamified Queue Preview Card (Middle + Right Screenshot Card):**
   - Frosted glass card showing a miniature animated "Live Queue Preview":
     - Top row: `"Your Turn Progress"` + `"You're Next!"` gold badge.
     - Animated warm-gold progress bar (`80%` filled) showing a customer moving from `#3` → `#1`.
     - Short 1-line explainer: *"Customers scan your QR and watch their live spot. You run the whole day with one thumb."*
4. **Primary CTA Stack (Middle Screenshot Stacked Pill Buttons):**
   - **Primary White Pill (`min-h-12`, full width):** `"Barber Sign In with Google"` (or `"Open My Dashboard"` when already signed in via Clerk).
   - **Secondary Gold Pill (`min-h-12`, full width):** `"How It Works"` (smooth-scrolls to the 3-step cards below).
   - **Outlined Glass Pill (`min-h-11`, full width):** `"Try Demo Queue"` (optional link to a seeded demo `/q/[demoSlug]` if present, hidden if no demo queue is seeded).
5. **3-Step "How It Works" Glass Cards (Right Screenshot Task Rows):**
   - 3 stacked frosted glass cards with rounded icon tiles on the left:
     1. **Print Your QR:** *"Every barber gets a private QR link with instant regenerate."*
     2. **Customers Join in 15s:** *"Name only — no app install, no login, live wait times."*
     3. **One-Thumb Next:** *"Tap Next as you cut; estimates learn your real pace."*

## Required UX States

- **Signed-out visitor:** Primary white pill reads `"Barber Sign In with Google"` -> triggers Clerk sign-in -> redirects to `/dashboard`.
- **Signed-in barber:** Primary white pill reads `"Go to My Dashboard"` -> routes straight to `/dashboard`.
- **Reduced motion:** Preview progress bar and hero halo render statically without looping pulse.

## Page Acceptance Checks

- Hero heading, glowing emblem, preview card, and primary `"Barber Sign In with Google"` CTA fit cleanly on a `375×812` mobile viewport without horizontal scroll.
- All three pill CTAs meet `>= 48px` tap height with `>= 8px` spacing.
