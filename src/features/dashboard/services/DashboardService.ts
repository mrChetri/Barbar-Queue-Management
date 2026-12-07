import crypto from "node:crypto";
import type { Prisma } from "@prisma/client";
import { computeUpdatedServiceAverage } from "@/features/dashboard/services/ServiceAverageCalculator";
import type {
  DashboardState,
  DashboardTicketItem,
  NextCustomerResult,
} from "@/features/dashboard/types/DashboardTypes";
import { getPrisma } from "@/shared/db/prisma";

function toTicketItem(ticket: {
  id: string;
  customerName: string;
  source: "SELF" | "WALK_IN";
  joinedAt: Date;
  calledAt: Date | null;
}): DashboardTicketItem {
  return {
    id: ticket.id,
    customerName: ticket.customerName,
    source: ticket.source,
    joinedAt: ticket.joinedAt.toISOString(),
    calledAt: ticket.calledAt ? ticket.calledAt.toISOString() : null,
  };
}

const TICKET_ITEM_SELECT = {
  id: true,
  customerName: true,
  source: true,
  joinedAt: true,
  calledAt: true,
} as const;

/** Fetch the current dashboard state scoped strictly by internal Barber.id. */
export async function getDashboardState(
  barberId: string,
): Promise<DashboardState> {
  const prisma = getPrisma();
  const barber = await prisma.barber.findUnique({
    where: { id: barberId },
    include: { queue: true },
  });

  if (!barber?.queue) {
    throw new Error("Barber queue not found.");
  }

  const startOfToday = new Date();
  startOfToday.setUTCHours(0, 0, 0, 0);

  const [servingTicket, waitingTickets, servedToday] = await Promise.all([
    prisma.ticket.findFirst({
      where: { queueId: barber.queue.id, status: "SERVING" },
      select: TICKET_ITEM_SELECT,
    }),
    prisma.ticket.findMany({
      where: { queueId: barber.queue.id, status: "WAITING" },
      orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
      select: TICKET_ITEM_SELECT,
    }),
    prisma.ticket.count({
      where: {
        queueId: barber.queue.id,
        status: "DONE",
        finishedAt: { gte: startOfToday },
      },
    }),
  ]);

  return {
    barberId: barber.id,
    barberName: barber.name,
    queueId: barber.queue.id,
    joinSlug: barber.queue.joinSlug,
    isOpen: barber.queue.isOpen,
    avgServiceMinutes: barber.queue.avgServiceMinutes,
    servedCount: barber.queue.servedCount,
    servedToday,
    serving: servingTicket ? toTicketItem(servingTicket) : null,
    waiting: waitingTickets.map(toTicketItem),
  };
}

interface LockedQueueRow {
  id: string;
  avgServiceMinutes: number;
  servedCount: number;
}

async function lockOwnedQueue(
  tx: Prisma.TransactionClient,
  barberId: string,
  expectedQueueId?: string,
): Promise<
  | { ok: true; queue: LockedQueueRow }
  | { ok: false; code: "FORBIDDEN"; error: string }
> {
  const lockedQueues = await tx.$queryRaw<LockedQueueRow[]>`
    SELECT id, "avgServiceMinutes", "servedCount"
    FROM "Queue"
    WHERE "barberId" = ${barberId}
    FOR UPDATE
  `;

  const queue = lockedQueues[0];
  if (!queue) {
    return {
      ok: false,
      code: "FORBIDDEN",
      error: "Queue not found for this barber.",
    };
  }

  if (expectedQueueId && queue.id !== expectedQueueId) {
    return {
      ok: false,
      code: "FORBIDDEN",
      error: "You do not have permission to modify this queue.",
    };
  }

  return { ok: true, queue };
}

/**
 * Atomically finish the current SERVING ticket (updating learned average if
 * 2..120 min) and promote the earliest WAITING ticket to SERVING under a
 * Postgres row lock (`SELECT ... FOR UPDATE`).
 */
export async function advanceQueueToNextCustomer(
  barberId: string,
  expectedQueueId?: string,
): Promise<NextCustomerResult> {
  const prisma = getPrisma();

  const txResult = await prisma.$transaction(async (tx) => {
    const owned = await lockOwnedQueue(tx, barberId, expectedQueueId);
    if (!owned.ok) {
      return owned;
    }
    const { queue } = owned;

    const now = new Date();
    const servingTicket = await tx.ticket.findFirst({
      where: { queueId: queue.id, status: "SERVING" },
      select: { id: true, calledAt: true },
    });

    if (servingTicket) {
      await tx.ticket.update({
        where: { id: servingTicket.id },
        data: {
          status: "DONE",
          finishedAt: now,
          endedAt: now,
        },
      });

      if (servingTicket.calledAt) {
        const averageUpdate = computeUpdatedServiceAverage({
          currentAvg: queue.avgServiceMinutes,
          currentServedCount: queue.servedCount,
          calledAt: servingTicket.calledAt,
          finishedAt: now,
        });

        if (averageUpdate.updated) {
          await tx.queue.update({
            where: { id: queue.id },
            data: {
              avgServiceMinutes: averageUpdate.avgServiceMinutes,
              servedCount: averageUpdate.servedCount,
            },
          });
        }
      }
    }

    const nextWaiting = await tx.ticket.findFirst({
      where: { queueId: queue.id, status: "WAITING" },
      orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
      select: { id: true },
    });

    if (nextWaiting) {
      await tx.ticket.update({
        where: { id: nextWaiting.id },
        data: {
          status: "SERVING",
          calledAt: now,
        },
      });
    }

    return { ok: true as const };
  });

  if (!txResult.ok) {
    return txResult;
  }

  return {
    ok: true,
    state: await getDashboardState(barberId),
  };
}

/** Append a phone-less WALK_IN ticket to the back of the authenticated barber's queue. */
export async function addWalkInToQueue(
  barberId: string,
  customerName: string,
  expectedQueueId?: string,
): Promise<NextCustomerResult> {
  const prisma = getPrisma();

  const txResult = await prisma.$transaction(async (tx) => {
    const owned = await lockOwnedQueue(tx, barberId, expectedQueueId);
    if (!owned.ok) {
      return owned;
    }

    await tx.ticket.create({
      data: {
        queueId: owned.queue.id,
        customerName,
        ticketCode: crypto.randomBytes(16).toString("base64url"),
        status: "WAITING",
        source: "WALK_IN",
      },
    });

    return { ok: true as const };
  });

  if (!txResult.ok) {
    return txResult;
  }

  return {
    ok: true,
    state: await getDashboardState(barberId),
  };
}

/**
 * Mark an active WAITING or SERVING ticket owned by the barber as REMOVED
 * with `endedAt`, leaving `avgServiceMinutes` and `servedCount` untouched.
 */
export async function removeTicketFromQueue(
  barberId: string,
  ticketId: string,
): Promise<NextCustomerResult> {
  const prisma = getPrisma();

  const txResult = await prisma.$transaction(async (tx) => {
    const owned = await lockOwnedQueue(tx, barberId);
    if (!owned.ok) {
      return owned;
    }

    const ticket = await tx.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, queueId: true, status: true },
    });

    if (!ticket || ticket.queueId !== owned.queue.id) {
      return {
        ok: false as const,
        code: "FORBIDDEN" as const,
        error: "You do not have permission to modify this ticket.",
      };
    }

    if (ticket.status !== "WAITING" && ticket.status !== "SERVING") {
      return {
        ok: false as const,
        code: "INVALID_INPUT" as const,
        error: "Only active waiting or serving tickets can be removed.",
      };
    }

    await tx.ticket.update({
      where: { id: ticket.id },
      data: {
        status: "REMOVED",
        endedAt: new Date(),
      },
    });

    return { ok: true as const };
  });

  if (!txResult.ok) {
    return txResult;
  }

  return {
    ok: true,
    state: await getDashboardState(barberId),
  };
}
