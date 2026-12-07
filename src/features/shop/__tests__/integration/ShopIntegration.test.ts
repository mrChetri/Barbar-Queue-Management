// @vitest-environment node
import crypto from "node:crypto";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { getShopStorefrontSummary } from "@/features/shop/services/ShopService";
import { disconnectPrisma, getPrisma } from "@/shared/db/prisma";

const createdBarberIds: string[] = [];
const createdShopIds: string[] = [];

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

describe("ShopService integration", () => {
  it("loads per-barber waiting counts, open/closed flags, and rounded wait estimates", async () => {
    const prisma = getPrisma();
    const suffix = crypto.randomUUID().slice(0, 8);

    const shop = await prisma.shop.create({
      data: {
        name: `Fade King ${suffix}`,
        slug: `fade-king-${suffix}`,
      },
    });
    createdShopIds.push(shop.id);

    const openBarber = await prisma.barber.create({
      data: {
        clerkUserId: `clerk_open_${suffix}`,
        name: "Marcus",
        shopId: shop.id,
        queue: {
          create: {
            joinSlug: `marcus-${suffix}`,
            isOpen: true,
            defaultServiceMinutes: 20,
            avgServiceMinutes: 20,
            servedCount: 0,
          },
        },
      },
      include: { queue: true },
    });
    createdBarberIds.push(openBarber.id);

    const closedBarber = await prisma.barber.create({
      data: {
        clerkUserId: `clerk_closed_${suffix}`,
        name: "Teo",
        shopId: shop.id,
        queue: {
          create: {
            joinSlug: `teo-${suffix}`,
            isOpen: false,
            defaultServiceMinutes: 20,
            avgServiceMinutes: 20,
            servedCount: 0,
          },
        },
      },
      include: { queue: true },
    });
    createdBarberIds.push(closedBarber.id);

    await prisma.ticket.createMany({
      data: [
        {
          queueId: openBarber.queue!.id,
          customerName: "Devon",
          ticketCode: `t_serving_${suffix}`,
          status: "SERVING",
          calledAt: new Date(Date.now() - 5 * 60_000),
        },
        {
          queueId: openBarber.queue!.id,
          customerName: "Liam",
          ticketCode: `t_wait1_${suffix}`,
          status: "WAITING",
        },
        {
          queueId: openBarber.queue!.id,
          customerName: "Noah",
          ticketCode: `t_wait2_${suffix}`,
          status: "WAITING",
        },
        {
          queueId: openBarber.queue!.id,
          customerName: "Past",
          ticketCode: `t_done_${suffix}`,
          status: "DONE",
        },
      ],
    });

    const summary = await getShopStorefrontSummary(shop.slug);
    expect(summary).not.toBeNull();
    expect(summary?.shopName).toBe(shop.name);
    expect(summary?.barbers).toHaveLength(2);

    const marcus = summary?.barbers.find(
      (barber) => barber.barberId === openBarber.id,
    );
    expect(marcus).toMatchObject({
      barberName: "Marcus",
      joinSlug: `marcus-${suffix}`,
      isOpen: true,
      waitingCount: 2,
      estimatedWaitMinutes: 55,
    });

    const teo = summary?.barbers.find(
      (barber) => barber.barberId === closedBarber.id,
    );
    expect(teo).toMatchObject({
      barberName: "Teo",
      joinSlug: `teo-${suffix}`,
      isOpen: false,
      waitingCount: 0,
      estimatedWaitMinutes: 0,
    });
  }, 20_000);

  it("returns empty barbers list when shop has no barbers and null for unknown slugs", async () => {
    const prisma = getPrisma();
    const suffix = crypto.randomUUID().slice(0, 8);

    const emptyShop = await prisma.shop.create({
      data: {
        name: `Empty Shop ${suffix}`,
        slug: `empty-shop-${suffix}`,
      },
    });
    createdShopIds.push(emptyShop.id);

    const emptySummary = await getShopStorefrontSummary(emptyShop.slug);
    expect(emptySummary).not.toBeNull();
    expect(emptySummary?.barbers).toEqual([]);

    const missing = await getShopStorefrontSummary(`missing-${suffix}`);
    expect(missing).toBeNull();
  }, 20_000);
});
