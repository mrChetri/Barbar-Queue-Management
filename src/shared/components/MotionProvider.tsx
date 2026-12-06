"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/** Enforces OS reduced-motion preferences across all Framer Motion animations. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
