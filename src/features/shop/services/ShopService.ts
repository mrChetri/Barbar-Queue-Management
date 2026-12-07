import type {
  ShopBarberSummary,
  ShopStorefrontSummary,
} from "@/features/shop/types/ShopTypes";
import { getPrisma } from "@/shared/db/prisma";
import { estimateQueueWait } from "@/shared/utils/waitTimeEstimator";

/**
 * Fetch public shop storefront data including each barber's open status,
 * waiting count, and rounded wait estimate in a single query.
 */
export async function getShopStorefrontSummary(
  shopSlug: string,
): Promise<ShopStorefrontSummary | null> {
  const trimmedSlug = shopSlug.trim();
  if (!trimmedSlug) {
    return null;
  }

  const prisma = getPrisma();
  const shop = await prisma.shop.findUnique({
    where: { slug: trimmedSlug },
    include: {
      barbers: {
        orderBy: { createdAt: "asc" },
        include: {
          queue: {
            include: {
              tickets: {
                where: { status: { in: ["WAITING", "SERVING"] } },
                select: { status: true, calledAt: true },
              },
            },
          },
        },
      },
    },
  });

  if (!shop) {
    return null;
  }

  const barbers: ShopBarberSummary[] = [];

  for (const barber of shop.barbers) {
    if (!barber.queue) {
      continue;
    }

    const waitingCount = barber.queue.tickets.filter(
      (ticket) => ticket.status === "WAITING",
    ).length;
    const servingTicket = barber.queue.tickets.find(
      (ticket) => ticket.status === "SERVING",
    );

    const { estimatedWaitMinutes } = estimateQueueWait({
      defaultServiceMinutes: barber.queue.defaultServiceMinutes,
      avgServiceMinutes: barber.queue.avgServiceMinutes,
      servedCount: barber.queue.servedCount,
      waitingAhead: waitingCount,
      servingCalledAt: servingTicket?.calledAt ?? null,
    });

    barbers.push({
      barberId: barber.id,
      barberName: barber.name,
      joinSlug: barber.queue.joinSlug,
      isOpen: barber.queue.isOpen,
      waitingCount,
      estimatedWaitMinutes,
    });
  }

  return {
    shopId: shop.id,
    shopName: shop.name,
    shopSlug: shop.slug,
    barbers,
  };
}
