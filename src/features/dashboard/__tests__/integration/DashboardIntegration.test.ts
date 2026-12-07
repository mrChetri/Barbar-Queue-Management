// @vitest-environment node
import crypto from "node:crypto";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { GET as getDashboardRoute } from "@/app/api/dashboard/route";
import { addWalkInAction } from "@/features/dashboard/actions/addWalkInAction";
import { nextCustomerAction } from "@/features/dashboard/actions/nextCustomerAction";
import { regenerateQrAction } from "@/features/dashboard/actions/regenerateQrAction";
import { removeTicketAction } from "@/features/dashboard/actions/removeTicketAction";
import { toggleQueueOpenAction } from "@/features/dashboard/actions/toggleQueueOpenAction";
import { getOrProvisionBarberByClerkId } from "@/features/dashboard/services/BarberProvisioningService";
import { disconnectPrisma, getPrisma } from "@/shared/db/prisma";

const mockGetAuthSession = vi.fn();
vi.mock("@/shared/auth/session", () => ({
  getAuthSession: () => mockGetAuthSession(),
  getAuthDisplayName: () => Promise.resolve("Barber"),
}));

const createdBarberIds: string[] = [];

afterEach(async () => {
  mockGetAuthSession.mockReset();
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

describe("Barber provisioning & atomic nextCustomerAction integration", () => {
  it("idempotently provisions Barber + personal Queue on first login", async () => {
    const clerkUserId = `clerk_prov_${crypto.randomUUID().slice(0, 8)}`;

    const [first, second] = await Promise.all([
      getOrProvisionBarberByClerkId({ clerkUserId, name: "Imran" }),
      getOrProvisionBarberByClerkId({ clerkUserId, name: "Imran" }),
    ]);

    createdBarberIds.push(first.id);

    expect(first.id).toBe(second.id);
    expect(first.queue.id).toBe(second.queue.id);
    expect(first.queue.defaultServiceMinutes).toBe(20);
    expect(first.queue.isOpen).toBe(true);
    expect(first.queue.joinSlug).toMatch(/^[A-Za-z0-9_-]{22}$/);
  }, 15_000);

  it("rejects unauthenticated requests and cross-barber queue mutations", async () => {
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: false,
      clerkUserId: null,
    });

    const unauthAction = await nextCustomerAction({});
    expect(unauthAction.ok).toBe(false);
    if (!unauthAction.ok) {
      expect(unauthAction.code).toBe("UNAUTHENTICATED");
    }

    const unauthRoute = await getDashboardRoute();
    expect(unauthRoute.status).toBe(401);

    const barberA = await getOrProvisionBarberByClerkId({
      clerkUserId: `clerk_a_${crypto.randomUUID().slice(0, 8)}`,
      name: "Barber A",
    });
    const barberB = await getOrProvisionBarberByClerkId({
      clerkUserId: `clerk_b_${crypto.randomUUID().slice(0, 8)}`,
      name: "Barber B",
    });
    createdBarberIds.push(barberA.id, barberB.id);

    const prisma = getPrisma();
    await prisma.ticket.create({
      data: {
        queueId: barberB.queue.id,
        customerName: "B Customer",
        ticketCode: `b_${crypto.randomUUID().slice(0, 8)}`,
        status: "WAITING",
      },
    });

    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: barberA.clerkUserId,
    });

    const crossMutation = await nextCustomerAction({
      queueId: barberB.queue.id,
    });
    expect(crossMutation.ok).toBe(false);
    if (!crossMutation.ok) {
      expect(crossMutation.code).toBe("FORBIDDEN");
    }

    const bServingCount = await prisma.ticket.count({
      where: { queueId: barberB.queue.id, status: "SERVING" },
    });
    expect(bServingCount).toBe(0);
  }, 15_000);

  it("atomically finishes SERVING, updates average, promotes earliest WAITING, and prevents concurrent double-SERVING", async () => {
    const barber = await getOrProvisionBarberByClerkId({
      clerkUserId: `clerk_next_${crypto.randomUUID().slice(0, 8)}`,
      name: "Imran",
    });
    createdBarberIds.push(barber.id);

    const prisma = getPrisma();
    const tenMinAgo = new Date(Date.now() - 10 * 60_000);

    const servingTicket = await prisma.ticket.create({
      data: {
        queueId: barber.queue.id,
        customerName: "Current Chair",
        ticketCode: `cur_${crypto.randomUUID().slice(0, 8)}`,
        status: "SERVING",
        calledAt: tenMinAgo,
      },
    });

    const firstWaiting = await prisma.ticket.create({
      data: {
        queueId: barber.queue.id,
        customerName: "First Waiting",
        ticketCode: `w1_${crypto.randomUUID().slice(0, 8)}`,
        status: "WAITING",
        joinedAt: new Date(Date.now() - 5 * 60_000),
      },
    });

    const secondWaiting = await prisma.ticket.create({
      data: {
        queueId: barber.queue.id,
        customerName: "Second Waiting",
        ticketCode: `w2_${crypto.randomUUID().slice(0, 8)}`,
        status: "WAITING",
        joinedAt: new Date(Date.now() - 2 * 60_000),
      },
    });

    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: barber.clerkUserId,
    });

    // Fire two concurrent nextCustomerAction calls
    const [res1, res2] = await Promise.all([
      nextCustomerAction({ queueId: barber.queue.id }),
      nextCustomerAction({ queueId: barber.queue.id }),
    ]);

    expect(res1.ok).toBe(true);
    expect(res2.ok).toBe(true);

    const servingCount = await prisma.ticket.count({
      where: { queueId: barber.queue.id, status: "SERVING" },
    });
    expect(servingCount).toBe(1);

    const updatedOldServing = await prisma.ticket.findUnique({
      where: { id: servingTicket.id },
    });
    expect(updatedOldServing?.status).toBe("DONE");
    expect(updatedOldServing?.finishedAt).not.toBeNull();
    expect(updatedOldServing?.endedAt).not.toBeNull();

    const updatedQueue = await prisma.queue.findUnique({
      where: { id: barber.queue.id },
    });
    // First transaction had a ~10 min valid service; second finished First Waiting after ~0 min (ignored outlier)
    expect(updatedQueue?.servedCount).toBe(1);
    expect(updatedQueue?.avgServiceMinutes).toBeGreaterThanOrEqual(9.5);
    expect(updatedQueue?.avgServiceMinutes).toBeLessThanOrEqual(11);

    const activeServing = await prisma.ticket.findFirst({
      where: { queueId: barber.queue.id, status: "SERVING" },
    });
    // After two sequentialized transactions: servingTicket -> DONE, firstWaiting -> DONE, secondWaiting -> SERVING
    expect(activeServing?.id).toBe(secondWaiting.id);
    expect(firstWaiting.id).not.toBe(activeServing?.id);
  }, 15_000);

  it("enforces ownership on addWalkInAction and removeTicketAction, persists WALK_IN, and preserves average on REMOVED SERVING", async () => {
    const prisma = getPrisma();
    const suffix = crypto.randomUUID().slice(0, 8);
    const clerkA = `clerk_walk_a_${suffix}`;
    const clerkB = `clerk_walk_b_${suffix}`;

    const barberA = await getOrProvisionBarberByClerkId({
      clerkUserId: clerkA,
      name: "Barber A",
    });
    const barberB = await getOrProvisionBarberByClerkId({
      clerkUserId: clerkB,
      name: "Barber B",
    });
    createdBarberIds.push(barberA.id, barberB.id);

    // Unauthenticated rejected
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: false,
      clerkUserId: null,
    });
    const unauthWalkIn = await addWalkInAction({ customerName: "Walky" });
    expect(unauthWalkIn.ok).toBe(false);
    const unauthRemove = await removeTicketAction({ ticketId: "t_any" });
    expect(unauthRemove.ok).toBe(false);

    // Barber A adds walk-in
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: clerkA,
    });
    const walkInResult = await addWalkInAction({
      customerName: "  Jordan  ",
      queueId: barberA.queue.id,
    });
    expect(walkInResult.ok).toBe(true);
    if (!walkInResult.ok) return;

    expect(walkInResult.state.waiting).toHaveLength(1);
    expect(walkInResult.state.waiting[0]?.customerName).toBe("Jordan");
    expect(walkInResult.state.waiting[0]?.source).toBe("WALK_IN");

    const walkInTicketId = walkInResult.state.waiting[0]!.id;

    // Barber B cannot remove Barber A's ticket
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: clerkB,
    });
    const crossRemove = await removeTicketAction({ ticketId: walkInTicketId });
    expect(crossRemove).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Barber A sets baseline avgServiceMinutes = 18, servedCount = 3 and puts a SERVING ticket in chair
    await prisma.queue.update({
      where: { id: barberA.queue.id },
      data: { avgServiceMinutes: 18, servedCount: 3 },
    });
    const servingTicket = await prisma.ticket.create({
      data: {
        queueId: barberA.queue.id,
        customerName: "MidCut",
        ticketCode: `serving_${suffix}`,
        status: "SERVING",
        calledAt: new Date(Date.now() - 8 * 60_000),
      },
    });

    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: clerkA,
    });
    const removeServingResult = await removeTicketAction({
      ticketId: servingTicket.id,
    });
    expect(removeServingResult.ok).toBe(true);
    if (!removeServingResult.ok) return;

    expect(removeServingResult.state.serving).toBeNull();
    expect(removeServingResult.state.avgServiceMinutes).toBe(18);
    expect(removeServingResult.state.servedCount).toBe(3);

    const dbServing = await prisma.ticket.findUnique({
      where: { id: servingTicket.id },
    });
    expect(dbServing?.status).toBe("REMOVED");
    expect(dbServing?.endedAt).not.toBeNull();
  }, 45_000);

  it("enforces ownership on toggleQueueOpenAction and regenerateQrAction while keeping other barbers intact", async () => {
    const prisma = getPrisma();
    const suffix = crypto.randomUUID().slice(0, 8);
    const clerkA = `clerk_qr_a_${suffix}`;
    const clerkB = `clerk_qr_b_${suffix}`;

    const barberA = await getOrProvisionBarberByClerkId({
      clerkUserId: clerkA,
      name: "Barber A",
    });
    const barberB = await getOrProvisionBarberByClerkId({
      clerkUserId: clerkB,
      name: "Barber B",
    });
    createdBarberIds.push(barberA.id, barberB.id);

    const oldSlugA = barberA.queue.joinSlug;
    const slugB = barberB.queue.joinSlug;

    // Unauthenticated rejected
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: false,
      clerkUserId: null,
    });
    expect((await toggleQueueOpenAction({ isOpen: false })).ok).toBe(false);
    expect((await regenerateQrAction()).ok).toBe(false);

    // Cross-barber rejected
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: clerkB,
    });
    expect(
      await toggleQueueOpenAction({ isOpen: false, queueId: barberA.queue.id }),
    ).toMatchObject({ ok: false, code: "FORBIDDEN" });
    expect(
      await regenerateQrAction({ queueId: barberA.queue.id }),
    ).toMatchObject({ ok: false, code: "FORBIDDEN" });

    // Barber A closes, reopens, and regenerates QR
    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: clerkA,
    });
    const closeResult = await toggleQueueOpenAction({
      isOpen: false,
      queueId: barberA.queue.id,
    });
    expect(closeResult.ok).toBe(true);
    if (!closeResult.ok) return;
    expect(closeResult.state.isOpen).toBe(false);

    await toggleQueueOpenAction({ isOpen: true, queueId: barberA.queue.id });
    const regenerateResult = await regenerateQrAction({
      queueId: barberA.queue.id,
    });
    expect(regenerateResult.ok).toBe(true);
    if (!regenerateResult.ok) return;

    const newSlugA = regenerateResult.state.joinSlug;
    expect(newSlugA).not.toBe(oldSlugA);
    expect(newSlugA).toMatch(/^[A-Za-z0-9_-]{22}$/);

    // Barber B's joinSlug is untouched
    const dbBarberBQueue = await prisma.queue.findUnique({
      where: { id: barberB.queue.id },
    });
    expect(dbBarberBQueue?.joinSlug).toBe(slugB);
  }, 45_000);
});
