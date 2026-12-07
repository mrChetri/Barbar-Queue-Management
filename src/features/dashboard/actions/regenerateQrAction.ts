"use server";

import { regenerateQrSchema } from "@/features/dashboard/schemas/DashboardSchemas";
import { requireAuthenticatedBarber } from "@/features/dashboard/services/BarberProvisioningService";
import { regenerateQueueJoinSlug } from "@/features/dashboard/services/DashboardService";
import type { DashboardMutationResult } from "@/features/dashboard/types/DashboardTypes";

/** Server Action for a barber to rotate their queue's `joinSlug`, invalidating old QR links. */
export async function regenerateQrAction(input?: {
  queueId?: string;
}): Promise<DashboardMutationResult> {
  const parsed = regenerateQrSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      error: "Invalid queue identifier.",
    };
  }

  const barber = await requireAuthenticatedBarber();
  if (!barber) {
    return {
      ok: false,
      code: "UNAUTHENTICATED",
      error: "Please sign in to manage your queue.",
    };
  }

  try {
    return await regenerateQueueJoinSlug(barber.id, parsed.data?.queueId);
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "Could not regenerate QR code. Please try again.",
    };
  }
}
