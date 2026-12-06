"use client";

import { motion } from "motion/react";
import { GlassCard } from "@/shared/components/GlassCard";

/** Animated gamified queue progress preview card for the landing page. */
export function LandingMotionPreview() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      aria-label="Live queue preview"
    >
      <GlassCard elevated className="space-y-3.5 rounded-3xl">
        <div className="flex items-center justify-between gap-2">
          <span className="text-text-secondary text-sm font-semibold">
            Your Turn Progress
          </span>
          <span className="bg-gold text-gold-fg rounded-full px-3 py-1 text-xs font-bold">
            You&apos;re Next!
          </span>
        </div>

        <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/15 p-0.5">
          <motion.div
            initial={{ scaleX: 0.2 }}
            animate={{ scaleX: 0.8 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            style={{ transformOrigin: "left" }}
            className="bg-gold h-full w-full rounded-full"
          />
        </div>

        <div className="text-text-muted flex items-center justify-between text-xs font-medium">
          <span>#3 in line</span>
          <span className="text-text-secondary">80% closer to chair</span>
        </div>

        <p className="text-text-secondary text-sm leading-relaxed">
          Customers scan your QR and watch their live spot. You run the whole
          day with one thumb.
        </p>
      </GlassCard>
    </motion.section>
  );
}
