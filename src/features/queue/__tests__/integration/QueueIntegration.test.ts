// @vitest-environment node
import crypto from "node:crypto";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { GET as getTicketRoute } from "@/app/api/t/[ticketCode]/route";
import { joinQueueAction } from "@/features/queue/actions/joinQueueAction";
import {
  getPublicQueueSummary,
  getTicketStatus,
} from "@/features/queue/services/QueueService";
import { disconnectPrisma, getPrisma } from "@/shared/db/prisma";

const createdBarberIds: string[] = [];
const createdShopIds: string[] = [];

async function seedQueueFixture(options?: {
  isOpen?: boolean;
  withShop?: boolean;
  servedCount?: number;
  avgServiceMinutes?: number;
}) {
  const prisma = getPrisma();
  const suffix = crypto.randomUUID().slice(0, 8);
  let shopId: string | undefined;

  if (options?.withShop) {
    const shop = await prisma.shop.create({
      data: {
        name: `Ocean Cuts ${suffix}`,
        slug: `ocean-cuts-${suffix}`,
      },
    });
    shopId = shop.id;
    createdShopIds.push(shop.id);
  }

  const barber = await prisma.barber.create({
    data: {
      clerkUserId: `clerk_${suffix}`,
      name: `Imran ${suffix}`,
      shopId,
      queue: {
        create: {
          joinSlug: `imran-${suffix}`,
          isOpen: options?.isOpen ?? true,
          defaultServiceMinutes: 20,
          avgServiceMinutes: options?.avgServiceMinutes ?? 20,
          servedCount: options?.servedCount ?? 0,
        },
      },
    },
    include: { queue: true },
  });

  createdBarberIds.push(barber.id);
  return { barber, queue: barber.queue! };
}

afterEach(async () => {
  const prisma = getPrisma();
  if (createdBarberIds.length > 0) {
    await prisma.barber.deleteMany({
      where: { id: { in: createdBarberIds.splice(0) } },
    });
  }
  if (createdShopIds.length > 0) {
    await prisma.shop.deleteMany({
      where: { id: { in: createdShopIds.splice(0) } },
    });
  }
});

afterAll(async () => {
  await disconnectPrisma();
});

describe("QueueService & joinQueueAction integration", () => {
  it("creates a SELF ticket with a 16-byte URL-safe ticketCode and returns it", async () => {
    const { queue } = await seedQueueFixture({ withShop: true });

    const result = await joinQueueAction({
      joinSlug: queue.joinSlug,
      name: "  Ravi Kumar  ",
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.ticketCode).toMatch(/^[A-Za-z0-9_-]{22}$/);

    const prisma = getPrisma();
    const saved = await prisma.ticket.findUnique({
      where: { ticketCode: result.ticketCode },
    });
    expect(saved).not.toBeNull();
    expect(saved?.customerName).toBe("Ravi Kumar");
    expect(saved?.source).toBe("SELF");
    expect(saved?.status).toBe("WAITING");
  }, 15_000);

  it("rejects closed queue and invalid input without partial database writes", async () => {
    const { queue } = await seedQueueFixture({ isOpen: false });
    const prisma = getPrisma();

    const closedResult = await joinQueueAction({
      joinSlug: queue.joinSlug,
      name: "Arjun",
    });
    expect(closedResult.ok).toBe(false);
    if (!closedResult.ok) {
      expect(closedResult.code).toBe("QUEUE_CLOSED");
    }

    const invalidResult = await joinQueueAction({
      joinSlug: queue.joinSlug,
      name: "   ",
    });
    expect(invalidResult.ok).toBe(false);
    if (!invalidResult.ok) {
      expect(invalidResult.code).toBe("INVALID_INPUT");
    }

    const ticketCount = await prisma.ticket.count({
      where: { queueId: queue.id },
    });
    expect(ticketCount).toBe(0);
  }, 15_000);

  it("computes public queue summary and live ticket position/wait via GET /api/t/[ticketCode]", async () => {
    const { barber, queue } = await seedQueueFixture({
      withShop: true,
      servedCount: 3,
      avgServiceMinutes: 15,
    });
    const prisma = getPrisma();

    await prisma.ticket.create({
      data: {
        queueId: queue.id,
        customerName: "In Chair",
        ticketCode: `chair_${crypto.randomUUID().slice(0, 8)}`,
        status: "SERVING",
        calledAt: new Date(Date.now() - 5 * 60_000),
      },
    });

    const first = await joinQueueAction({
      joinSlug: queue.joinSlug,
      name: "First Waiting",
    });
    await new Promise((r) => setTimeout(r, 15));
    const second = await joinQueueAction({
      joinSlug: queue.joinSlug,
      name: "Second Waiting",
    });

    expect(first.ok && second.ok).toBe(true);
    if (!first.ok || !second.ok) return;

    const summary = await getPublicQueueSummary(queue.joinSlug);
    expect(summary).not.toBeNull();
    expect(summary?.barberName).toBe(barber.name);
    expect(summary?.waitingCount).toBe(2);
    expect(summary?.estimatedWaitMinutes).toBe(40);
    expect(summary?.estimatedWaitLabel).toBe("about 40 minutes");

    const response = await getTicketRoute(
      new Request(`http://localhost/api/t/${second.ticketCode}`),
      { params: Promise.resolve({ ticketCode: second.ticketCode }) },
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.customerName).toBe("Second Waiting");
    expect(body.status).toBe("WAITING");
    expect(body.position).toBe(2);
    expect(body.estimatedWaitMinutes).toBe(25);
    expect(body.estimatedWaitLabel).toBe("about 25 minutes");

    const missing = await getTicketStatus("nonexistent-code-123");
    expect(missing).toBeNull();
  }, 15_000);
});
