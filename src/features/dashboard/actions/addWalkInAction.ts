"use server";

import { addWalkInSchema } from "@/features/dashboard/schemas/DashboardSchemas";
import { requireAuthenticatedBarber } from "@/features/dashboard/services/BarberProvisioningService";
import { addWalkInToQueue } from "@/features/dashboard/services/DashboardService";
import type { DashboardMutationResult } from "@/features/dashboard/types/DashboardTypes";

/** Server Action for a barber to add a phone-less walk-in customer to their queue. */
export async function addWalkInAction(input: {
  customerName: string;
  queueId?: string;
}): Promise<DashboardMutationResult> {
  const parsed = addWalkInSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      error: parsed.error.issues[0]?.message ?? "Please enter a valid name.",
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
    return await addWalkInToQueue(
      barber.id,
      parsed.data.customerName,
      parsed.data.queueId,
    );
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "Could not add walk-in customer. Please try again.",
    };
  }
}
