# Clerk Google sign-in isolated behind local Barber ID

Status: accepted

We use Clerk for barber Google sign-in on Day 1 instead of setting up Auth.js or Better Auth directly against Neon Postgres, prioritizing fast initial delivery for a one-day build. To minimize vendor lock-in, `clerkUserId` lives only on the `Barber` table, first sign-in auto-provisions a solo `Barber` and `Queue`, and all internal data models and ownership checks use our own `Barber.id`.

## Considered Options

- **Clerk with local `Barber.id` boundary (chosen):** Fastest Day-1 setup with prebuilt Google sign-in UI and middleware; external auth ID remains isolated behind `Barber`.
- **Auth.js / Better Auth with Google OAuth in Postgres:** Zero external auth dependency and no future migration path, but requires configuring Google Cloud OAuth credentials and session tables upfront.
