import { Scissors } from "lucide-react";

/** Animated glowing glass barber emblem with breathing cyan/gold aura. */
export function BarberEmblem() {
  return (
    <div className="relative flex items-center justify-center">
      <span
        aria-hidden="true"
        className="animate-ocean-breathe bg-cyan-glow/25 absolute h-28 w-28 rounded-full blur-xl"
      />
      <div className="glass-card-elevated border-cyan-glow/40 relative flex h-22 w-22 items-center justify-center rounded-full border">
        <Scissors aria-hidden="true" className="text-gold h-9 w-9" />
      </div>
    </div>
  );
}
