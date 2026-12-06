"use server";

import { joinQueue } from "@/features/queue/services/QueueService";
import type { JoinQueueResult } from "@/features/queue/types/QueueTypes";

/** Server Action for a customer joining a barber's queue via QR link. */
export async function joinQueueAction(input: {
  joinSlug: string;
  name: string;
}): Promise<JoinQueueResult> {
  try {
    return await joinQueue(input);
  } catch {
    return {
      ok: false,
      code: "UNKNOWN",
      error: "Something went wrong while joining the queue. Please try again.",
    };
  }
}
