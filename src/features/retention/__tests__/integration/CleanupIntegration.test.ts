// @vitest-environment node
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { GET as getCleanupRoute } from "@/app/api/cron/cleanup/route";
import { disconnectPrisma, getPrisma } from "@/shared/db/prisma";

const createdBarberIds: string[] = [];

afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  const prisma = getPrisma();
  if (createdBarberIds.length > 0) {
    await prisma.barber.deleteMany({
      where: { id: { in: createdBarberIds.splice(0) } },
    });
  }
});

afterAll(async () => {
  await disconnectPrisma();
});

describe("GET /api/cron/cleanup integration", () => {
  it("rejects missing, invalid, or unset CRON_SECRET with 401", async () => {
    vi.stubEnv("CRON_SECRET", "");
    const unsetSecret = await getCleanupRoute(
      new NextRequest("http://localhost/api/cron/cleanup", {
        headers: { authorization: "Bearer " },
      }),
    );
    expect(unsetSecret.status).toBe(401);

    vi.stubEnv("CRON_SECRET", "test-cron-secret-123");

    const missingAuth = await getCleanupRoute(
      new NextRequest("http://localhost/api/cron/cleanup"),
    );
    expect(missingAuth.status).toBe(401);

    const wrongAuth = await getCleanupRoute(
      new NextRequest("http://localhost/api/cron/cleanup", {
        headers: { authorization: "Bearer wrong-secret" },
      }),
    );
    expect(wrongAuth.status).toBe(401);
  });

  it("purges only DONE/REMOVED tickets older than 30 days and preserves active tickets and Queue averages", async () => {
    vi.stubEnv("CRON_SECRET", "test-cron-secret-123");
    const fixedNow = new Date("2026-12-07T12:00:00.000Z");
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(fixedNow);

    const prisma = getPrisma();
    const suffix = crypto.randomUUID().slice(0, 8);
    const barber = await prisma.barber.create({
      data: {
        clerkUserId: `clerk_cron_${suffix}`,
        name: `Cron Barber ${suffix}`,
        queue: {
          create: {
            joinSlug: `cron-${suffix}`,
            avgServiceMinutes: 17.5,
            servedCount: 4,
          },
        },
      },
      include: { queue: true },
    });
    createdBarberIds.push(barber.id);
    const queueId = barber.queue!.id;

    const msPerDay = 24 * 60 * 60 * 1000;
    const oldEndedAt = new Date(fixedNow.getTime() - 31 * msPerDay);
    const exactBoundaryEndedAt = new Date(fixedNow.getTime() - 30 * msPerDay);
    const recentEndedAt = new Date(fixedNow.getTime() - 10 * msPerDay);
    const oldJoinedAt = new Date(fixedNow.getTime() - 40 * msPerDay);

    await prisma.ticket.createMany({
      data: [
        {
          queueId,
          customerName: "Old Done",
          ticketCode: `old_done_${suffix}`,
          status: "DONE",
          endedAt: oldEndedAt,
        },
        {
          queueId,
          customerName: "Old Removed",
          ticketCode: `old_removed_${suffix}`,
          status: "REMOVED",
          endedAt: oldEndedAt,
        },
        {
          queueId,
          customerName: "Boundary Done",
          ticketCode: `boundary_done_${suffix}`,
          status: "DONE",
          endedAt: exactBoundaryEndedAt,
        },
        {
          queueId,
          customerName: "Recent Done",
          ticketCode: `recent_done_${suffix}`,
          status: "DONE",
          endedAt: recentEndedAt,
        },
        {
          queueId,
          customerName: "Active Serving",
          ticketCode: `active_serving_${suffix}`,
          status: "SERVING",
          joinedAt: oldJoinedAt,
          calledAt: oldJoinedAt,
        },
        {
          queueId,
          customerName: "Active Waiting",
          ticketCode: `active_waiting_${suffix}`,
          status: "WAITING",
          joinedAt: oldJoinedAt,
        },
      ],
    });

    const response = await getCleanupRoute(
      new NextRequest("http://localhost/api/cron/cleanup", {
        headers: { authorization: "Bearer test-cron-secret-123" },
      }),
    );

    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      ok: boolean;
      deletedCount: number;
    };
    expect(payload.ok).toBe(true);
    expect(payload.deletedCount).toBe(2);

    const remainingCodes = (
      await prisma.ticket.findMany({
        where: { queueId },
        select: { ticketCode: true },
      })
    ).map((ticket) => ticket.ticketCode);

    expect(remainingCodes).not.toContain(`old_done_${suffix}`);
    expect(remainingCodes).not.toContain(`old_removed_${suffix}`);
    expect(remainingCodes).toContain(`boundary_done_${suffix}`);
    expect(remainingCodes).toContain(`recent_done_${suffix}`);
    expect(remainingCodes).toContain(`active_serving_${suffix}`);
    expect(remainingCodes).toContain(`active_waiting_${suffix}`);

    const updatedQueue = await prisma.queue.findUnique({
      where: { id: queueId },
    });
    expect(updatedQueue?.avgServiceMinutes).toBe(17.5);
    expect(updatedQueue?.servedCount).toBe(4);
  }, 30_000);
});
