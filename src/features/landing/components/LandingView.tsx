import { QrCode, Scissors, Smartphone, Sparkles, Zap } from "lucide-react";
import { BarberEmblem } from "@/shared/components/BarberEmblem";
import { GlassCard } from "@/shared/components/GlassCard";
import { OceanShell } from "@/shared/components/OceanShell";
import { buttonVariants } from "@/shared/components/ui/Button";
import { cn } from "@/shared/utils/cn";
import { BarberAuthCta } from "./BarberAuthCta";
import { LandingMotionPreview } from "./LandingMotionPreview";

export interface LandingViewProps {
  isSignedIn: boolean;
  clerkEnabled: boolean;
}

const HOW_IT_WORKS_STEPS = [
  {
    icon: QrCode,
    title: "Print Your QR",
    description:
      "Each barber gets a personal QR link they can regenerate anytime.",
  },
  {
    icon: Smartphone,
    title: "Customers Join in Seconds",
    description: "Enter a name; no app download or customer account needed.",
  },
  {
    icon: Zap,
    title: "One-Thumb Next",
    description: "Call the next customer and let wait estimates adapt to your pace.",
  },
];

/** Gamified Midnight Ocean Glass landing screen following design/pages/landing.md. */
export function LandingView({ isSignedIn, clerkEnabled }: LandingViewProps) {
  return (
    <OceanShell className="gap-5 pb-10">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="glass-card flex h-10 w-10 items-center justify-center rounded-full">
            <Scissors aria-hidden="true" className="text-gold h-5 w-5" />
          </span>
          <span className="font-display text-text-primary text-lg font-extrabold tracking-tight">
            BarberQueue
          </span>
        </div>

        <span className="glass-card text-text-secondary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold">
          <span
            aria-hidden="true"
            className="bg-status-success h-2 w-2 rounded-full"
          />
          Live Queue
        </span>
      </header>

      <section className="flex flex-col items-center gap-4 pt-2 text-center">
        <BarberEmblem />

        <h1 className="font-display text-text-primary text-[32px] font-extrabold leading-[1.15] tracking-tight">
          Skip the Waiting Room Guesswork.
        </h1>

        <p className="glass-card border-cyan-glow/35 text-text-secondary inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium">
          <Sparkles aria-hidden="true" className="text-cyan-glow h-4 w-4" />
          Scan QR · Join in Seconds
        </p>
      </section>

      <LandingMotionPreview />

      <section className="flex flex-col gap-3" aria-label="Get started">
        <BarberAuthCta isSignedIn={isSignedIn} clerkEnabled={clerkEnabled} />
        <p className="text-text-secondary text-center text-sm leading-relaxed">
          Customer? Scan your barber&apos;s QR with your phone camera to join the queue.
        </p>

        <a
          href="#how-it-works"
          className={cn(
            buttonVariants({ variant: "gold", size: "default" }),
            "w-full",
          )}
        >
          How It Works
        </a>
      </section>

      <section id="how-it-works" className="space-y-3 pt-2">
        <h2 className="font-display text-text-primary text-xl font-extrabold">
          How It Works
        </h2>

        <div className="flex flex-col gap-3">
          {HOW_IT_WORKS_STEPS.map((step) => {
            const StepIcon = step.icon;
            return (
              <GlassCard
                key={step.title}
                className="flex items-start gap-3.5 p-4"
              >
                <span className="bg-hero-start/25 text-cyan-glow flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                  <StepIcon aria-hidden="true" className="h-5 w-5" />
                </span>
                <div className="space-y-1">
                  <h3 className="text-text-primary text-base font-semibold">
                    {step.title}
                  </h3>
                  <p className="text-text-secondary text-sm leading-snug">
                    {step.description}
                  </p>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>
    </OceanShell>
  );
}
