import { auth } from "@clerk/nextjs/server";
import { isClerkConfigured } from "./clerk-config";

export interface AuthSession {
  isSignedIn: boolean;
  clerkUserId: string | null;
}

/** Read Clerk authentication state without leaking Clerk types to features. */
export async function getAuthSession(): Promise<AuthSession> {
  if (!isClerkConfigured()) {
    return { isSignedIn: false, clerkUserId: null };
  }

  const { userId } = await auth();
  return {
    isSignedIn: Boolean(userId),
    clerkUserId: userId ?? null,
  };
}
