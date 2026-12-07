import { GlassCard } from "@/shared/components/GlassCard";
import { OceanShell } from "@/shared/components/OceanShell";

export default function ShopStorefrontLoading() {
  return (
    <OceanShell className="gap-5" aria-busy="true" aria-label="Loading shop">
      <div className="glass-card h-40 motion-safe:animate-pulse rounded-3xl" />
      <div className="flex flex-col gap-3">
        <GlassCard className="h-24 motion-safe:animate-pulse rounded-2xl" >
          <span className="sr-only">Loading barber</span>
        </GlassCard>
        <GlassCard className="h-24 motion-safe:animate-pulse rounded-2xl">
          <span className="sr-only">Loading barber</span>
        </GlassCard>
      </div>
    </OceanShell>
  );
}
