import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/shared/utils/cn";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors cursor-pointer select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "bg-cta-white-bg text-cta-white-fg font-bold hover:bg-cta-white-bg/90 shadow-lg shadow-black/20",
        gold: "bg-gold text-gold-fg font-bold hover:bg-gold/90 shadow-lg shadow-gold/15",
        outline:
          "bg-transparent border border-border-gold text-text-primary hover:bg-white/10",
        destructive:
          "bg-status-danger/15 border border-status-danger/35 text-red-200 hover:bg-status-danger/25",
        ghost: "bg-transparent text-text-secondary hover:bg-white/10 hover:text-text-primary",
      },
      size: {
        default: "min-h-12 px-6 py-3 text-base",
        lg: "min-h-14 px-7 py-3.5 text-lg",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

/** Pill-styled accessible button aligned with Midnight Ocean Glass tokens. */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, type = "button", ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
