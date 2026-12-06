import type { ReactNode } from "react";
import { cn } from "@/shared/utils/cn";

/** Centered mobile-first shell floating over the Midnight Ocean backdrop. */
export function OceanShell({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="ocean-backdrop min-h-dvh w-full overflow-x-hidden">
      <main
        className={cn(
          "mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 py-6",
          className,
        )}
      >
        {children}
      </main>
    </div>
  );
}
