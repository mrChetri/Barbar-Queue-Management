import { AlertCircle, Clock, Scissors, Store, Users } from "lucide-react";
import Link from "next/link";
import type {
  ShopBarberSummary,
  ShopStorefrontSummary,
} from "@/features/shop/types/ShopTypes";
import { GlassCard } from "@/shared/components/GlassCard";
import { OceanShell } from "@/shared/components/OceanShell";

export interface ShopStorefrontViewProps {
  shop: ShopStorefrontSummary | null;
}

function formatBarberWaitSummary(barber: ShopBarberSummary): string {
  const waitText =
    barber.estimatedWaitMinutes > 0
      ? `about ${barber.estimatedWaitMinutes} min`
      : "No wait";
  return `${barber.waitingCount} waiting · ${waitText}`;
}

function BarberCardContent({ barber }: { barber: ShopBarberSummary }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="truncate text-base font-semibold text-text-primary sm:text-lg">
            {barber.barberName}
          </h2>
          {barber.isOpen ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-success/35 bg-status-success/15 px-2.5 py-0.5 text-xs font-semibold text-status-success">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-status-success"
              />
              Open
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-danger/35 bg-status-danger/15 px-2.5 py-0.5 text-xs font-semibold text-red-200">
              Closed
            </span>
          )}
        </div>

        <p className="flex items-center gap-1.5 text-sm text-text-secondary">
          <Users aria-hidden="true" className="h-4 w-4 shrink-0 text-cyan-glow" />
          <span className="truncate tabular-nums">
            {formatBarberWaitSummary(barber)}
          </span>
        </p>
      </div>

      {barber.isOpen ? (
        <span className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-full bg-cta-white-bg px-5 text-base font-bold text-cta-white-fg shadow-lg shadow-black/20 transition-colors group-hover:bg-cta-white-bg/90">
          Join
        </span>
      ) : (
        <button
          type="button"
          disabled
          className="inline-flex min-h-12 shrink-0 cursor-not-allowed items-center justify-center rounded-full border border-border-glass bg-white/10 px-5 text-base font-semibold text-text-muted opacity-60"
        >
          Closed
        </button>
      )}
    </div>
  );
}

/** Public multi-barber shop storefront showing each barber's live queue status. */
export function ShopStorefrontView({ shop }: ShopStorefrontViewProps) {
  if (!shop) {
    return (
      <OceanShell className="justify-center">
        <GlassCard elevated className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-danger/15 text-status-danger">
            <AlertCircle aria-hidden="true" className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-text-primary">
            We couldn&apos;t find this shop.
          </h1>
          <p className="text-sm text-text-secondary">
            Double-check the shop link or ask your barber for their direct QR code.
          </p>
        </GlassCard>
      </OceanShell>
    );
  }

  return (
    <OceanShell className="gap-5">
      <header className="ocean-hero-curve relative overflow-hidden rounded-3xl border border-border-glass px-5 py-6 text-center shadow-lg">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-border-glass bg-white/10 backdrop-blur-md">
          <Store aria-hidden="true" className="h-7 w-7 text-text-primary" />
        </div>
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-text-primary">
          {shop.shopName}
        </h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Choose a barber to join their live line.
        </p>
      </header>

      {shop.barbers.length === 0 ? (
        <GlassCard className="space-y-3 py-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-cyan-glow">
            <Scissors aria-hidden="true" className="h-6 w-6" />
          </div>
          <p className="text-base font-medium text-text-secondary">
            No barbers are listed in this shop yet.
          </p>
        </GlassCard>
      ) : (
        <section aria-label="Barbers in shop" className="flex flex-col gap-3">
          {shop.barbers.map((barber) =>
            barber.isOpen ? (
              <Link
                key={barber.barberId}
                href={`/q/${encodeURIComponent(barber.joinSlug)}`}
                aria-label={`Join ${barber.barberName}'s queue (${formatBarberWaitSummary(barber)})`}
                className="glass-card group block rounded-2xl p-4 transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss"
              >
                <BarberCardContent barber={barber} />
              </Link>
            ) : (
              <div
                key={barber.barberId}
                className="glass-card rounded-2xl p-4 opacity-90"
              >
                <BarberCardContent barber={barber} />
              </div>
            ),
          )}
        </section>
      )}

      <footer className="mt-auto flex items-center justify-center gap-2 pt-2 text-xs text-text-muted">
        <Clock aria-hidden="true" className="h-3.5 w-3.5" />
        <span>Live wait estimates update automatically as cuts finish.</span>
      </footer>
    </OceanShell>
  );
}
