# Design System: Barber Queue Management

> **Scope note:** This document owns visual tokens, layout rules, motion, and UX states. Code architecture and folder layout follow [nextjs-code-conventions](file:///D:/nextjs%20projects/Barbar-Queue-Management/.agents/skills/nextjs-code-conventions/SKILL.md) (`src/app/`, `src/features/`, `src/shared/`).

---

## 1. Visual Direction & Theme Mode

- **Style:** Midnight Ocean Glassmorphism with gamified depth, glowing cyan headers, frosted dark cards, and high-contrast pill CTAs (matching the uploaded mobile app inspiration).
- **Theme mode:** **Dark-mode only** in v1. Every screen renders over a deep midnight ocean gradient so frosted glass surfaces maintain crisp contrast without light-mode glare or dual-theme maintenance.

---

## 2. Color Tokens (Semantic CSS Variables)

Define semantic tokens in `src/app/globals.css` (`@theme` / `:root`) and consume them via Tailwind utilities — never hardcode raw hex values inside feature components.

| Token | Value | Usage |
|---|---|---|
| `--bg-abyss` | `#061420` | Root page backdrop (deepest midnight ocean) |
| `--bg-ocean` | `#091E2E` | Primary scroll canvas / lower sheet surface |
| `--bg-hero-start` | `#1494B8` | Curved top hero ocean gradient start |
| `--bg-hero-end` | `#0B3954` | Curved top hero ocean gradient fade into canvas |
| `--surface-glass` | `rgba(13, 43, 66, 0.65)` | Default frosted card (`backdrop-filter: blur(16px)`) |
| `--surface-glass-elevated` | `rgba(19, 59, 89, 0.78)` | Highlighted cards (`Now Serving`, active celebration card) |
| `--border-glass` | `rgba(255, 255, 255, 0.16)` | 1px frosted card border |
| `--border-gold` | `rgba(245, 184, 65, 0.50)` | Outlined secondary pill border & highlight ring |
| `--text-primary` | `#FFFFFF` | Headings, primary card titles, counts |
| `--text-secondary` | `#B8D4E6` | Subtitles, wait-time labels, helper text (`>= 7:1` on `--bg-ocean`) |
| `--text-muted` | `#7FA3BC` | Timestamps, secondary metadata (`>= 4.5:1` on `--bg-ocean`) |
| `--cta-white-bg` | `#FFFFFF` | Primary action pill fill (`Next Customer`, `Join Queue`, `Barber Sign In`) |
| `--cta-white-fg` | `#061420` | Text on white pill |
| `--accent-gold` | `#F5B841` | Secondary CTA pill, progress bar fill, `"It's your turn"` glow, `Walk-in` / highlight badges |
| `--accent-gold-fg` | `#061420` | Text on gold pill |
| `--accent-cyan` | `#28C4DF` | Live pulse ring, `"You're next"` glow, timeline active dot, focus ring |
| `--status-success` | `#22C55E` | Open queue badge, active/ready indicator |
| `--status-warning` | `#F5B841` | Waiting / attention indicator |
| `--status-danger` | `#EF4444` | Validation error, closed badge, `Remove` destructive confirm |

---

## 3. Typography & Scale

Load via `next/font/google` in `src/app/layout.tsx`:
- **Display / Headings:** `Nunito` (`weights: 700, 800, 900`) — rounded, friendly, bold mobile-app presence.
- **Body / UI:** `DM Sans` (`weights: 400, 500, 600, 700`) — crisp geometric readability at small sizes.
- **Numeric counters/timers:** apply `tabular-nums` so elapsed chair timers and queue counts never jitter.

| Role | Font | Size / Line-height | Weight |
|---|---|---|---|
| Hero Greeting / Page Title | Nunito | `30px–34px` (`1.875rem–2.125rem`) / `1.15` | `800` |
| Position / Wait Stat Hero | Nunito | `36px–44px` (`2.25rem–2.75rem`) / `1.05` | `900` |
| Section Heading | Nunito | `20px` (`1.25rem`) / `1.25` | `800` |
| Card Title | DM Sans | `16px–18px` (`1rem–1.125rem`) / `1.35` | `600` |
| Body / Input | DM Sans | `16px` (`1rem`) / `1.5` *(prevents iOS auto-zoom on inputs)* | `400–500` |
| Caption / Badge | DM Sans | `12px–13px` (`0.75rem–0.8125rem`) / `1.3` | `500–600` |

---

## 4. Layout Shell, Spacing & Radius

- **Mobile-first viewport:** Every public route (`/`, `/q/[joinSlug]`, `/t/[ticketCode]`, `/s/[shopSlug]`) renders inside a centered phone-width column (`max-w-md` / `448px`, `mx-auto`, `min-h-dvh`) floating over the `--bg-abyss` ocean backdrop with subtle radial ambient light.
- **Responsive dashboard exception:** `/dashboard` uses the same `max-w-md` single-column layout on mobile (`< 1024px`) and expands to a clean 2-column glass grid (`max-w-4xl`) on tablet/desktop (`lg:`).
- **Spacing rhythm:** `16px` (`px-4`) outer phone gutter, `16px` (`gap-4`) vertical stack between major blocks, `16px–20px` (`p-4` / `p-5`) card padding.
- **Radius system:**
  - Glass cards & sheets: `rounded-3xl` (`24px`) for hero sheets, `rounded-2xl` (`16px`) for list/stat cards.
  - Buttons, badges, inputs, and progress tracks: `rounded-full` (`9999px`) pill shape (`rounded-2xl` for multiline/form inputs if needed, `rounded-full` preferred for single-line name input).
- **Elevation & glass recipe:**
  ```css
  background: var(--surface-glass);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid var(--border-glass);
  box-shadow: 0 12px 32px -8px rgba(3, 12, 22, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.12);
  ```

---

## 5. Shared Components & Interaction Conventions

Built with **Tailwind CSS + shadcn/ui + Lucide React** (`lucide-react`):

- **Button Hierarchy (all interactive CTAs >= `48px` height, `gap-2` minimum between adjacent touch targets):**
  1. **Primary White Pill:** `bg-white text-[#061420] font-bold rounded-full min-h-12` (main screen action: `Join Queue`, `Next Customer`, `Barber Sign In`).
  2. **Secondary Gold Pill:** `bg-[#F5B841] text-[#061420] font-bold rounded-full min-h-12` (featured secondary action: `View Live Demo`, `Add Walk-in`).
  3. **Outlined Glass Pill:** `bg-transparent border border-[#F5B841]/50 text-white rounded-full min-h-11` (tertiary actions: `QR Code`, `Join another person`).
  4. **Destructive Action:** `Remove` pill uses muted coral/red tint (`bg-red-500/15 border-red-400/35 text-red-200`) and always opens a `shadcn/ui` `AlertDialog` confirmation before mutating.
- **Animated Hero Header & Glowing Emblem:**
  - Curved cyan-teal gradient header (`--bg-hero-start` -> `--bg-hero-end`) or floating centered glass orb holding a crisp Lucide SVG icon (`Scissors`) surrounded by a gentle cyan/gold pulse ring.
- **Progress Bar:**
  - Rounded white/translucent track (`h-3.5 rounded-full bg-white/15`) with an animated warm-gold fill (`bg-[#F5B841]`) matching the screenshot's XP/wave progress bar.
- **Vertical Queue Timeline:**
  - Waiting list rows connect along a subtle dashed vertical line with circular status nodes on the left (matching the `Active Predictions` timeline in the reference screenshot).
- **Forms & Feedback:**
  - Visible label above inputs (never placeholder-only).
  - Input font size `>= 16px` (`text-base`) so iOS Safari never zooms on focus.
  - Inline validation error directly below the field.
  - Action buttons immediately disable (`disabled` + spinner) while a Server Action request is in flight to block double-taps.
- **Icons:** Use `lucide-react` SVGs exclusively — never use Unicode emojis as UI icons.

---

## 6. Motion & Animation (`motion/react`)

- **Library:** Framer Motion (`motion/react`) paired with Tailwind CSS transitions.
- **Signature animations:**
  - **Queue list shifts:** `AnimatePresence` + `layout` spring (`stiffness: 380, damping: 30`) so waiting cards glide upward smoothly when `Next` or `Remove` is tapped.
  - **Card entrance:** Subtle vertical rise (`y: 12 -> 0`, `opacity: 0 -> 1`, `220ms`) on initial render.
  - **Hero ambient glow:** Slow subtle breathing scale/opacity on the emblem halo (`4s` loop, GPU-composited `transform`/`opacity` only).
  - **Pill press feedback:** `whileTap={{ scale: 0.97 }}`.
  - **Celebration / Next state:** Soft gold/cyan glow transition when a ticket shifts to `"You're next"` or `"It's your turn"`.
- **Reduced motion:** Wrap animations in `<MotionConfig reducedMotion="user">` and guard CSS keyframes with `@media (prefers-reduced-motion: reduce)` so users with reduced-motion enabled see instant, non-moving transitions.

---

## 7. Accessibility & Anti-Patterns

- **Contrast:** Keep all readable body and label text at `>= 4.5:1` against `--bg-ocean` / `--surface-glass` (never dim text below `#7FA3BC` on dark glass).
- **Keyboard & Focus:** Visible `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#28C4DF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#061420]` on every interactive control.
- **Live updates:** Use `aria-live="polite"` on the ticket position & banner container so screen readers announce turn changes without stealing focus.
- **Anti-patterns to avoid:**
  - No horizontal overflow at `375px` width.
  - No unlabelled icon-only buttons (`aria-label` required on back/QR/close icon buttons).
  - No animating `width`, `height`, `top`, or `left` for card motion (use `transform` / `opacity` / `scaleX`).
  - No multi-column clutter on customer screens.
