# BarberQueue

**A mobile-first walk-in queue management app for barbers and their customers.**

[Live demo](https://barber-queue-gamma.vercel.app) · [Sample shop](https://barber-queue-gamma.vercel.app/s/fade-king) · [Architecture decisions](docs/adr)

## The problem

Walk-in customers often wait in a physical queue without knowing when their turn will arrive. For small barbershops, managing a queue verbally while cutting hair is distracting, and appointment-only booking does not fit every walk-in business.

BarberQueue turns this into a simple, phone-first workflow: customers scan a QR code and see their queue position without creating an account, while barbers can manage customers from a dedicated dashboard. The product aims to reduce uncertainty for customers and interruptions for barbers without requiring an expensive booking system or app installation.

## How it works

1. A barber signs in with Google and gets a personal queue and QR link.
2. Customers scan the QR code, enter their name, and receive a private ticket URL.
3. The ticket displays queue position, estimated wait, and status. It refreshes automatically every 30 seconds while visible.
4. The barber calls the next customer, adds walk-ins, removes tickets, opens or closes the queue, or regenerates the QR link from the dashboard.

## Key features

- Per-barber QR queues and an optional multi-barber shop directory.
- Customer ticket tracking without account registration or app installation.
- Adaptive service-time estimates based on completed appointments.
- Authenticated barber dashboard with queue ownership checks.
- Transactional queue advancement, backed by a database constraint allowing only one serving ticket per queue.
- Scheduled cleanup logic for completed or removed tickets older than 30 days.

## Technology

| Layer | Technology |
| --- | --- |
| Web application | Next.js (App Router), React, TypeScript |
| UI | Tailwind CSS, Motion, QRCode.react |
| Data | PostgreSQL, Prisma ORM |
| Identity | Clerk (Google sign-in for barbers) |
| Validation | Zod |
| Testing | Vitest, React Testing Library, Playwright |
| Deployment | Vercel |

## Architecture

~~~mermaid
flowchart LR
    B[Barber dashboard] --> A[Next.js routes and server actions]
    C[Customer QR join and ticket] --> A
    A --> S[Feature services and validation]
    B -. sign-in .-> CL[Clerk]
    S --> P[(PostgreSQL via Prisma)]
~~~

The feature-based structure separates queue, dashboard, shop and retention logic from routes and shared infrastructure. [Architecture decisions](docs/adr) document three key choices: per-barber QR routing, Clerk isolated behind an internal barber ID, and visibility-aware polling instead of WebSockets.

## Run locally

Prerequisites: a supported Node.js version, pnpm, a PostgreSQL development database and a Clerk development application.

~~~bash
git clone https://github.com/mrChetri/Barbar-Queue-Management.git
cd Barbar-Queue-Management
pnpm install
cp .env.example .env.local
~~~

Set your own DATABASE_URL, DATABASE_URL_TEST, Clerk keys, CRON_SECRET and NEXT_PUBLIC_APP_URL in .env.local. Never commit actual credentials. Use a dedicated development and test database, not a production database.

~~~bash
pnpm db:generate
pnpm db:push
pnpm db:seed # optional sample shop and queues
pnpm dev
~~~

Open http://localhost:3000. With demo data seeded locally, /s/fade-king shows the sample shop directory. Configure Google sign-in in Clerk to use the barber dashboard.

## Quality checks

~~~bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
~~~

The repository contains unit, component, database integration and desktop/mobile end-to-end tests. Database-backed tests need a dedicated test database; browser tests need the configured Playwright browser. Test definitions are available under src/features and tests/.

## Project status and next steps

Deployed portfolio project. The public demo showcases the customer-facing experience; authenticated queue management requires a barber account. This does not claim active commercial usage or an independently audited production system.

A next step would be a pilot in a local barbershop, tracking actual wait times, estimate accuracy, queue abandonment and the effort needed for the barber to manage the queue. Those measurements would help validate the product before expanding it to more shops.

Built by [Gopal Chetri](https://github.com/mrChetri).
