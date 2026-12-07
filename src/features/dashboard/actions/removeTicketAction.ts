"use server";

import { removeTicketSchema } from "@/features/dashboard/schemas/DashboardSchemas";
import { requireAuthenticatedBarber } from "@/features/dashboard/services/BarberProvisioningService";
import { removeTicketFromQueue } from "@/features/dashboard/services/DashboardService";
import type { DashboardMutationResult } from "@/features/dashboard/types/DashboardTypes";

/** Server Action for a barber to mark an active WAITING or SERVING ticket as REMOVED. */
export async function removeTicketAction(input: {
  ticketId: string;
}): Promise<DashboardMutationResult> {
  const parsed = removeTicketSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      code: "INVALID_INPUT",
      error: parsed.error.issues[0]?.message ?? "Invalid ticket identifier.",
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
    return await removeTicketFromQueue(barber.id, parsed.data.ticketId);
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "Could not remove customer. Please try again.",
    };
  }
}
