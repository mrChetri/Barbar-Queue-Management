// @vitest-environment node
import crypto from "node:crypto";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { GET as getTicketRoute } from "@/app/api/t/[ticketCode]/route";
import { regenerateQrAction } from "@/features/dashboard/actions/regenerateQrAction";
import { toggleQueueOpenAction } from "@/features/dashboard/actions/toggleQueueOpenAction";
import { getOrProvisionBarberByClerkId } from "@/features/dashboard/services/BarberProvisioningService";
import { joinQueueAction } from "@/features/queue/actions/joinQueueAction";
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

describe("Cross-feature QR lifecycle & queue availability integration", () => {
  it("blocks joins when closed or after QR regeneration while keeping existing tickets active", async () => {
    const suffix = crypto.randomUUID().slice(0, 8);
    const clerkId = `clerk_qr_flow_${suffix}`;

    const barber = await getOrProvisionBarberByClerkId({
      clerkUserId: clerkId,
      name: "Flow Barber",
    });
    createdBarberIds.push(barber.id);

    const oldSlug = barber.queue.joinSlug;

    const joinResult = await joinQueueAction({
      joinSlug: oldSlug,
      name: "Existing Customer",
    });
    expect(joinResult.ok).toBe(true);
    if (!joinResult.ok) return;

    mockGetAuthSession.mockResolvedValue({
      isSignedIn: true,
      clerkUserId: clerkId,
    });

    const closeResult = await toggleQueueOpenAction({
      isOpen: false,
      queueId: barber.queue.id,
    });
    expect(closeResult.ok).toBe(true);

    const closedJoin = await joinQueueAction({
      joinSlug: oldSlug,
      name: "Late Customer",
    });
    expect(closedJoin).toMatchObject({ ok: false, code: "QUEUE_CLOSED" });

    await toggleQueueOpenAction({ isOpen: true, queueId: barber.queue.id });
    const regenerateResult = await regenerateQrAction({
      queueId: barber.queue.id,
    });
    expect(regenerateResult.ok).toBe(true);
    if (!regenerateResult.ok) return;

    const oldJoin = await joinQueueAction({
      joinSlug: oldSlug,
      name: "Stale Poster",
    });
    expect(oldJoin).toMatchObject({ ok: false, code: "NOT_FOUND" });

    const newJoin = await joinQueueAction({
      joinSlug: regenerateResult.state.joinSlug,
      name: "Fresh Scan",
    });
    expect(newJoin.ok).toBe(true);

    const ticketResponse = await getTicketRoute(
      new Request(`http://localhost/api/t/${joinResult.ticketCode}`),
      { params: Promise.resolve({ ticketCode: joinResult.ticketCode }) },
    );
    expect(ticketResponse.status).toBe(200);
    const ticketBody = (await ticketResponse.json()) as {
      customerName: string;
      status: string;
    };
    expect(ticketBody.customerName).toBe("Existing Customer");
    expect(ticketBody.status).toBe("WAITING");
  }, 45_000);
});
