import { config as loadEnv } from "dotenv";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ path: ".env", quiet: true });

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is required to run seed.");
}

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const DEMO_BARBERS = [
  {
    clerkUserId: "seed_barber_marcus",
    name: "Marcus Vance",
    joinSlug: "fade-king-marcus",
    isOpen: true,
    defaultServiceMinutes: 20,
    avgServiceMinutes: 18,
    servedCount: 5,
    tickets: [
      {
        ticketCode: "seed_ticket_marcus_serving",
        customerName: "Devon",
        status: "SERVING",
      },
      {
        ticketCode: "seed_ticket_marcus_wait_1",
        customerName: "Liam",
        status: "WAITING",
      },
      {
        ticketCode: "seed_ticket_marcus_wait_2",
        customerName: "Noah",
        status: "WAITING",
      },
    ],
  },
  {
    clerkUserId: "seed_barber_elena",
    name: "Elena Cruz",
    joinSlug: "fade-king-elena",
    isOpen: true,
    defaultServiceMinutes: 20,
    avgServiceMinutes: 20,
    servedCount: 0,
    tickets: [],
  },
  {
    clerkUserId: "seed_barber_teo",
    name: "Teo Brooks",
    joinSlug: "fade-king-teo",
    isOpen: false,
    defaultServiceMinutes: 25,
    avgServiceMinutes: 25,
    servedCount: 2,
    tickets: [],
  },
];

async function main() {
  const shop = await prisma.shop.upsert({
    where: { slug: "fade-king" },
    update: { name: "Fade King Barber Shop" },
    create: {
      name: "Fade King Barber Shop",
      slug: "fade-king",
    },
  });

  for (const entry of DEMO_BARBERS) {
    const barber = await prisma.barber.upsert({
      where: { clerkUserId: entry.clerkUserId },
      update: {
        name: entry.name,
        shopId: shop.id,
      },
      create: {
        clerkUserId: entry.clerkUserId,
        name: entry.name,
        shopId: shop.id,
      },
    });

    const queue = await prisma.queue.upsert({
      where: { barberId: barber.id },
      update: {
        joinSlug: entry.joinSlug,
        isOpen: entry.isOpen,
        defaultServiceMinutes: entry.defaultServiceMinutes,
        avgServiceMinutes: entry.avgServiceMinutes,
        servedCount: entry.servedCount,
      },
      create: {
        barberId: barber.id,
        joinSlug: entry.joinSlug,
        isOpen: entry.isOpen,
        defaultServiceMinutes: entry.defaultServiceMinutes,
        avgServiceMinutes: entry.avgServiceMinutes,
        servedCount: entry.servedCount,
      },
    });

    for (const ticket of entry.tickets) {
      await prisma.ticket.upsert({
        where: { ticketCode: ticket.ticketCode },
        update: {
          queueId: queue.id,
          customerName: ticket.customerName,
          status: ticket.status,
          calledAt: ticket.status === "SERVING" ? new Date() : null,
        },
        create: {
          queueId: queue.id,
          customerName: ticket.customerName,
          ticketCode: ticket.ticketCode,
          status: ticket.status,
          calledAt: ticket.status === "SERVING" ? new Date() : null,
        },
      });
    }
  }

  console.log(`Seeded shop "/s/${shop.slug}" with ${DEMO_BARBERS.length} barbers.`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
