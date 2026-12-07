"use server";

import { toggleQueueOpenSchema } from "@/features/dashboard/schemas/DashboardSchemas";
import { requireAuthenticatedBarber } from "@/features/dashboard/services/BarberProvisioningService";
import { toggleQueueOpen } from "@/features/dashboard/services/DashboardService";
import type { DashboardMutationResult } from "@/features/dashboard/types/DashboardTypes";

/** Server Action for a barber to toggle their queue Open/Closed (`isOpen`). */
export async function toggleQueueOpenAction(input: {
  isOpen: boolean;
  queueId?: string;
}): Promise<DashboardMutationResult> {
  const parsed = toggleQueueOpenSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      error: "Invalid queue availability payload.",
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
    return await toggleQueueOpen(
      barber.id,
      parsed.data.isOpen,
      parsed.data.queueId,
    );
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "Could not update queue availability. Please try again.",
    };
  }
}
