import { LandingView } from "@/features/landing/components/LandingView";
import { isClerkConfigured } from "@/shared/auth/clerk-config";
import { getAuthSession } from "@/shared/auth/session";

export default async function HomePage() {
  const session = await getAuthSession();
  const clerkEnabled = isClerkConfigured();

  return (
    <LandingView
      isSignedIn={session.isSignedIn}
      clerkEnabled={clerkEnabled}
    />
  );
}
