import type { ReactNode } from "react";
import { cn } from "@/shared/utils/cn";

/** Frosted glass card surface matching design/MASTER.md elevation tokens. */
export function GlassCard({
  children,
  elevated = false,
  className,
}: {
  children: ReactNode;
  elevated?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        elevated ? "glass-card-elevated" : "glass-card",
        "rounded-2xl p-5",
        className,
      )}
    >
      {children}
    </div>
  );
}
