"use server";

import { z } from "zod";
import { requireAuthenticatedBarber } from "@/features/dashboard/services/BarberProvisioningService";
import { advanceQueueToNextCustomer } from "@/features/dashboard/services/DashboardService";
import type { NextCustomerResult } from "@/features/dashboard/types/DashboardTypes";

const nextCustomerSchema = z
  .object({
    queueId: z.string().trim().min(1).optional(),
  })
  .optional();

/** Server Action to atomically advance the authenticated barber's queue. */
export async function nextCustomerAction(input?: {
  queueId?: string;
}): Promise<NextCustomerResult> {
  const parsed = nextCustomerSchema.safeParse(input);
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
    return await advanceQueueToNextCustomer(barber.id, parsed.data?.queueId);
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "Could not advance the queue. Please try again.",
    };
  }
}
