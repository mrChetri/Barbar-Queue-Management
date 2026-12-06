# Visibility-aware 30-second polling over realtime push

Status: accepted

Customer ticket pages poll `GET /api/t/[ticketCode]` every 30 seconds — pausing when the browser tab is hidden and fetching immediately on focus via the Page Visibility API — instead of using WebSockets, Server-Sent Events, or a third-party realtime broker. This remains stateless on Vercel's free serverless tier with zero extra external services, matches 15–20 minute service cadences, and avoids waking Neon Postgres while phones are locked.

## Considered Options

- **30-second polling + Page Visibility API (chosen):** Stateless, free, no extra accounts or SDKs, handles mobile screen-sleep resume cleanly.
- **Third-party realtime broker (Ably / Pusher / Supabase Realtime):** Instant updates under 1 second and fewer database reads, but adds external service configuration and pub/sub sync complexity on Day 1.
