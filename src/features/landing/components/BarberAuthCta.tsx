"use client";

import { SignInButton } from "@clerk/nextjs";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Button, buttonVariants } from "@/shared/components/ui/Button";
import { cn } from "@/shared/utils/cn";

export interface BarberAuthCtaProps {
  isSignedIn: boolean;
  clerkEnabled: boolean;
}

/** Primary barber authentication CTA respecting Clerk configuration state. */
export function BarberAuthCta({
  isSignedIn,
  clerkEnabled,
}: BarberAuthCtaProps) {
  if (isSignedIn) {
    return (
      <Link
        href="/dashboard"
        prefetch={false}
        className={cn(
          buttonVariants({ variant: "primary", size: "default" }),
          "w-full",
        )}
      >
        Go to My Dashboard
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Link>
    );
  }

  if (!clerkEnabled) {
    return (
      <div className="space-y-2 text-center">
        <Button variant="primary" className="w-full" disabled>
          Barber Sign In with Google
          <ArrowRight aria-hidden="true" className="h-4 w-4" />
        </Button>
        <p className="text-text-muted text-xs">
          Barber sign-in is temporarily unavailable. You can still try the demo above.
        </p>
      </div>
    );
  }

  return (
    <SignInButton mode="modal" forceRedirectUrl="/dashboard">
      <Button variant="primary" className="w-full">
        Barber Sign In with Google
        <ArrowRight aria-hidden="true" className="h-4 w-4" />
      </Button>
    </SignInButton>
  );
}
