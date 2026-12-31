"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { GlassCard } from "@/shared/components/GlassCard";
import { Button } from "@/shared/components/ui/Button";

const SAMPLE_STAGES = [
  { position: "3rd", status: "2 ahead", wait: "About 30 min", progress: 33 },
  { position: "2nd", status: "1 ahead", wait: "About 15 min", progress: 50 },
  { position: "Next", status: "Get ready", wait: "Almost your turn", progress: 92 },
  { position: "Your turn", status: "Now serving", wait: "Head to the chair", progress: 100 },
] as const;

/** Interactive sample ticket; this preview never reads or changes a real queue. */
export function LandingMotionPreview() {
  const [step, setStep] = useState(0);
  const stage = SAMPLE_STAGES[step]!;
  const isLast = step === SAMPLE_STAGES.length - 1;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      aria-label="Interactive sample queue"
    >
      <GlassCard elevated className="space-y-4 rounded-3xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-cyan-glow text-xs font-bold tracking-wide uppercase">
            Interactive demo
          </span>
          <span className="bg-white/10 text-text-secondary rounded-full px-3 py-1 text-xs font-semibold">
            Sample ticket
          </span>
        </div>
        <div className="space-y-3" role="status" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-text-secondary text-sm font-semibold">
              Your Turn Progress
            </span>
            <span className="bg-gold text-gold-fg rounded-full px-3 py-1 text-xs font-bold">
              {stage.status}
            </span>
          </div>
          <div className="flex flex-wrap items-end justify-between gap-2">
            <p className="font-display text-text-primary text-3xl font-extrabold tracking-tight">
              {stage.position}
            </p>
            <p className="text-text-secondary text-sm font-semibold">
              {stage.wait}
            </p>
          </div>
          <div
            role="progressbar"
            aria-label="Sample queue progress"
            aria-valuenow={stage.progress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-3.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5"
          >
            <motion.div
              initial={false}
              animate={{ scaleX: stage.progress / 100 }}
              transition={{ duration: 0.45, ease: "easeOut" }}
              style={{ transformOrigin: "left" }}
              className="bg-gold h-full w-full rounded-full"
            />
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full"
          onClick={() => setStep((current) => (current + 1) % SAMPLE_STAGES.length)}
        >
          {isLast ? "Reset demo" : "Advance sample queue"}
        </Button>
        <p className="text-text-secondary text-sm leading-relaxed">
          Try the customer experience without signing in. This sample does not
          change a real queue.
        </p>
      </GlassCard>
    </motion.section>
  );
}
