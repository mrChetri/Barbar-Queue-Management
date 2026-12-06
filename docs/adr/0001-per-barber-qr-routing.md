# Per-barber QR routing with optional shop storefront

Status: accepted

Each barber owns one queue with its own `joinSlug` at `/q/[joinSlug]`, while multi-barber shops can optionally expose a read-only directory at `/s/[shopSlug]` linking to each barber's queue. Choosing per-barber QR codes instead of a single shared shop QR keeps join submissions simple (`{ name }` only) and ensures regenerating one barber's QR never invalidates another barber's printed code.

## Considered Options

- **One QR per barber (`/q/[joinSlug]`) + optional `/s/[shopSlug]` directory (chosen):** Independent QR rotation per barber, direct join page, no `barberId` ambiguity on submit.
- **Single shop QR (`/s/[shopSlug]`) for all barbers:** Fewer posters in a multi-barber shop, but regenerating the QR affects every barber in that shop.
