import crypto from "node:crypto";
import { joinQueueSchema } from "@/features/queue/schemas/QueueSchemas";
import {
  calculateTicketWaitMinutes,
  formatWaitLabel,
  getExpectedServiceMinutes,
  roundWaitMinutes,
} from "@/features/queue/services/WaitTimeEstimator";
import type {
  JoinQueueResult,
  PublicQueueSummary,
  TicketStatusPayload,
} from "@/features/queue/types/QueueTypes";
import { getPrisma } from "@/shared/db/prisma";

function estimateQueueWait(input: {
  defaultServiceMinutes: number;
  avgServiceMinutes: number;
  servedCount: number;
  waitingAhead: number;
  servingCalledAt: Date | null;
}): { estimatedWaitMinutes: number; estimatedWaitLabel: string } {
  const expectedServiceMinutes = getExpectedServiceMinutes({
    defaultServiceMinutes: input.defaultServiceMinutes,
    avgServiceMinutes: input.avgServiceMinutes,
    servedCount: input.servedCount,
  });

  const rawWait = calculateTicketWaitMinutes({
    waitingAhead: input.waitingAhead,
    expectedServiceMinutes,
    servingCalledAt: input.servingCalledAt,
  });
  const estimatedWaitMinutes = roundWaitMinutes(rawWait);

  return {
    estimatedWaitMinutes,
    estimatedWaitLabel: formatWaitLabel(estimatedWaitMinutes),
  };
}

/** Fetch public queue summary for a barber's QR join page. */
export async function getPublicQueueSummary(
  joinSlug: string,
): Promise<PublicQueueSummary | null> {
  const prisma = getPrisma();
  const queue = await prisma.queue.findUnique({
    where: { joinSlug },
    include: {
      barber: {
        include: { shop: true },
      },
    },
  });

  if (!queue) {
    return null;
  }

  const [waitingCount, servingTicket] = await Promise.all([
    prisma.ticket.count({
      where: { queueId: queue.id, status: "WAITING" },
    }),
    prisma.ticket.findFirst({
      where: { queueId: queue.id, status: "SERVING" },
      select: { calledAt: true },
    }),
  ]);

  const { estimatedWaitMinutes, estimatedWaitLabel } = estimateQueueWait({
    defaultServiceMinutes: queue.defaultServiceMinutes,
    avgServiceMinutes: queue.avgServiceMinutes,
    servedCount: queue.servedCount,
    waitingAhead: waitingCount,
    servingCalledAt: servingTicket?.calledAt ?? null,
  });

  return {
    barberName: queue.barber.name,
    shopName: queue.barber.shop?.name ?? null,
    joinSlug: queue.joinSlug,
    isOpen: queue.isOpen,
    waitingCount,
    estimatedWaitMinutes,
    estimatedWaitLabel,
  };
}

/** Validate input, verify queue is open, and create a SELF ticket with a 16-byte URL-safe code. */
export async function joinQueue(input: {
  joinSlug: string;
  name: string;
}): Promise<JoinQueueResult> {
  const parsed = joinQueueSchema.safeParse(input);
  if (!parsed.success) {
    const firstMessage =
      parsed.error.issues[0]?.message ?? "Please enter a valid name.";
    return {
      ok: false,
      code: "INVALID_INPUT",
      error: firstMessage,
    };
  }

  const prisma = getPrisma();
  const queue = await prisma.queue.findUnique({
    where: { joinSlug: parsed.data.joinSlug },
    select: { id: true, isOpen: true },
  });

  if (!queue) {
    return {
      ok: false,
      code: "NOT_FOUND",
      error: "This code is no longer valid. Ask the barber for the new one.",
    };
  }

  if (!queue.isOpen) {
    return {
      ok: false,
      code: "QUEUE_CLOSED",
      error: "This queue isn't taking customers right now.",
    };
  }

  const ticketCode = crypto.randomBytes(16).toString("base64url");
  const ticket = await prisma.ticket.create({
    data: {
      queueId: queue.id,
      customerName: parsed.data.name,
      ticketCode,
      source: "SELF",
      status: "WAITING",
    },
    select: { ticketCode: true },
  });

  return {
    ok: true,
    ticketCode: ticket.ticketCode,
  };
}

/** Compute live ticket status, position, and wait estimate for a ticketCode. */
export async function getTicketStatus(
  ticketCode: string,
): Promise<TicketStatusPayload | null> {
  const prisma = getPrisma();
  const ticket = await prisma.ticket.findUnique({
    where: { ticketCode },
    include: {
      queue: {
        include: {
          barber: {
            include: { shop: true },
          },
        },
      },
    },
  });

  if (!ticket) {
    return null;
  }

  const basePayload = {
    ticketCode: ticket.ticketCode,
    customerName: ticket.customerName,
    status: ticket.status,
    barberName: ticket.queue.barber.name,
    shopName: ticket.queue.barber.shop?.name ?? null,
    joinSlug: ticket.queue.joinSlug,
  };

  if (ticket.status === "SERVING") {
    return {
      ...basePayload,
      position: null,
      estimatedWaitMinutes: 0,
      estimatedWaitLabel: "It's your turn",
    };
  }

  if (ticket.status !== "WAITING") {
    return {
      ...basePayload,
      position: null,
      estimatedWaitMinutes: 0,
      estimatedWaitLabel: "",
    };
  }

  const [waitingAhead, servingTicket] = await Promise.all([
    prisma.ticket.count({
      where: {
        queueId: ticket.queueId,
        status: "WAITING",
        OR: [
          { joinedAt: { lt: ticket.joinedAt } },
          { joinedAt: ticket.joinedAt, id: { lt: ticket.id } },
        ],
      },
    }),
    prisma.ticket.findFirst({
      where: { queueId: ticket.queueId, status: "SERVING" },
      select: { calledAt: true },
    }),
  ]);

  const { estimatedWaitMinutes, estimatedWaitLabel } = estimateQueueWait({
    defaultServiceMinutes: ticket.queue.defaultServiceMinutes,
    avgServiceMinutes: ticket.queue.avgServiceMinutes,
    servedCount: ticket.queue.servedCount,
    waitingAhead,
    servingCalledAt: servingTicket?.calledAt ?? null,
  });

  return {
    ...basePayload,
    position: waitingAhead + 1,
    estimatedWaitMinutes,
    estimatedWaitLabel,
  };
}
