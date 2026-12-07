import { getPrisma } from "@/shared/db/prisma";

const RETENTION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface CleanupResult {
  deletedCount: number;
  cutoff: string;
}

/**
 * Delete DONE and REMOVED tickets whose `endedAt` is strictly older than 30 days.
 * Active (WAITING / SERVING) tickets and Queue pace metrics are never modified.
 */
export async function purgeExpiredTickets(
  now: Date = new Date(),
): Promise<CleanupResult> {
  const cutoffDate = new Date(now.getTime() - RETENTION_DAYS * MS_PER_DAY);
  const prisma = getPrisma();

  const deleted = await prisma.ticket.deleteMany({
    where: {
      status: { in: ["DONE", "REMOVED"] },
      endedAt: { lt: cutoffDate },
    },
  });

  return {
    deletedCount: deleted.count,
    cutoff: cutoffDate.toISOString(),
  };
}
