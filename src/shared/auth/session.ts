import { auth, currentUser } from "@clerk/nextjs/server";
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

/** Resolve the signed-in user's display name from Clerk (fallback "Barber"). */
export async function getAuthDisplayName(): Promise<string> {
  if (!isClerkConfigured()) {
    return "Barber";
  }

  try {
    const user = await currentUser();
    const fullName = [user?.firstName, user?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    return fullName || user?.username || "Barber";
  } catch {
    return "Barber";
  }
}
