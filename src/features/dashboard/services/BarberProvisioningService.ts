import crypto from "node:crypto";
import type { Barber, Queue } from "@prisma/client";
import { getAuthDisplayName, getAuthSession } from "@/shared/auth/session";
import { getPrisma } from "@/shared/db/prisma";

export type ProvisionedBarber = Barber & { queue: Queue };

function createDefaultQueueData() {
  return {
    joinSlug: crypto.randomBytes(16).toString("base64url"),
    defaultServiceMinutes: 20,
    isOpen: true,
  };
}

async function findBarberWithQueue(clerkUserId: string) {
  return getPrisma().barber.findUnique({
    where: { clerkUserId },
    include: { queue: true },
  });
}

/**
 * Idempotently find or create a Barber and their personal Queue (`shopId = null`)
 * for a given Clerk user ID, handling concurrent first-login races safely.
 */
export async function getOrProvisionBarberByClerkId(input: {
  clerkUserId: string;
  name?: string;
}): Promise<ProvisionedBarber> {
  const prisma = getPrisma();
  const displayName = input.name?.trim() || "Barber";

  const existing = await findBarberWithQueue(input.clerkUserId);
  if (existing?.queue) {
    return existing as ProvisionedBarber;
  }

  if (existing && !existing.queue) {
    const queue = await prisma.queue.create({
      data: {
        barberId: existing.id,
        ...createDefaultQueueData(),
      },
    });
    return { ...existing, queue };
  }

  try {
    const created = await prisma.barber.create({
      data: {
        clerkUserId: input.clerkUserId,
        name: displayName,
        shopId: null,
        queue: {
          create: createDefaultQueueData(),
        },
      },
      include: { queue: true },
    });
    return created as ProvisionedBarber;
  } catch (error) {
    // Handle concurrent first-login unique constraint race (P2002)
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      const raced = await findBarberWithQueue(input.clerkUserId);
      if (raced?.queue) {
        return raced as ProvisionedBarber;
      }
    }
    throw error;
  }
}

/**
 * Resolve the authenticated Barber from Clerk session without leaking Clerk
 * types to callers. Returns null when unauthenticated.
 */
export async function requireAuthenticatedBarber(): Promise<ProvisionedBarber | null> {
  const session = await getAuthSession();
  if (!session.isSignedIn || !session.clerkUserId) {
    return null;
  }

  const existing = await findBarberWithQueue(session.clerkUserId);
  if (existing?.queue) {
    return existing as ProvisionedBarber;
  }

  const displayName = await getAuthDisplayName();
  return getOrProvisionBarberByClerkId({
    clerkUserId: session.clerkUserId,
    name: displayName,
  });
}
