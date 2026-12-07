import crypto from "node:crypto";
import { expect, test } from "@playwright/test";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local", quiet: true });
loadEnv({ path: ".env", quiet: true });

const connectionString = process.env.DATABASE_URL ?? "";
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const createdBarberIds: string[] = [];

test.afterEach(async () => {
  if (createdBarberIds.length > 0) {
    await prisma.barber.deleteMany({
      where: { id: { in: createdBarberIds.splice(0) } },
    });
  }
});

test.afterAll(async () => {
  await prisma.$disconnect();
});

async function assertNoHorizontalOverflow(page: import("@playwright/test").Page) {
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(hasOverflow).toBe(false);
}

test.describe("Multi-client Customer & Barber Journeys E2E", () => {
  test("multi-customer join, Next advancement, and QR regeneration across two browser contexts", async ({
    browser,
  }) => {
    test.setTimeout(90_000);

    const suffix = crypto.randomUUID().slice(0, 8);
    const oldJoinSlug = `e2e_barber_${suffix}`;
    const barber = await prisma.barber.create({
      data: {
        clerkUserId: `clerk_e2e_${suffix}`,
        name: `E2E Barber ${suffix}`,
        queue: {
          create: {
            joinSlug: oldJoinSlug,
            isOpen: true,
            defaultServiceMinutes: 20,
          },
        },
      },
      include: { queue: true },
    });
    createdBarberIds.push(barber.id);
    const queueId = barber.queue!.id;

    const context1 = await browser.newContext();
    const context2 = await browser.newContext();
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const networkErrors: string[] = [];
    for (const targetPage of [page1, page2]) {
      targetPage.on("console", (msg) => {
        if (
          msg.type() === "error" &&
          !msg.text().includes("SECURITY WARNING: The SSL modes")
        ) {
          consoleErrors.push(msg.text());
        }
      });
      targetPage.on("pageerror", (err) => pageErrors.push(err.message));
      targetPage.on("response", (res) => {
        if (res.status() >= 500) {
          networkErrors.push(`${res.status()} ${res.url()}`);
        }
      });
    }

    try {
      // Check landing page has no horizontal overflow at 375x812
      await page1.setViewportSize({ width: 375, height: 812 });
      await page1.goto("/");
      await assertNoHorizontalOverflow(page1);

      // Customer 1 joins
      await page1.goto(`/q/${oldJoinSlug}`);
      await assertNoHorizontalOverflow(page1);

      await page1.getByLabel(/Your Name/i).fill("Customer One");
      const joinButton1 = page1.getByRole("button", { name: /Join Queue/i });
      await expect(joinButton1).toBeEnabled({ timeout: 15_000 });
      await joinButton1.click();
      await expect(page1).toHaveURL(/\/t\/[A-Za-z0-9_-]+/, { timeout: 25_000 });
      await expect(page1.getByText("Customer One")).toBeVisible();
      await expect(
        page1.getByRole("heading", { name: "You're Next" }),
      ).toBeVisible();

      // Customer 2 joins
      await page2.goto(`/q/${oldJoinSlug}`);
      await page2.getByLabel(/Your Name/i).fill("Customer Two");
      const joinButton2 = page2.getByRole("button", { name: /Join Queue/i });
      await expect(joinButton2).toBeEnabled({ timeout: 15_000 });
      await joinButton2.click();
      await expect(page2).toHaveURL(/\/t\/[A-Za-z0-9_-]+/, { timeout: 25_000 });
      await expect(page2.getByText("Customer Two")).toBeVisible();
      await expect(
        page2.getByRole("heading", { name: "You're 2nd" }),
      ).toBeVisible();

      // Advance queue: Customer 1 -> SERVING, Customer 2 -> 1st in waiting ("You're next")
      const firstWaiting = await prisma.ticket.findFirst({
        where: { queueId, status: "WAITING" },
        orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
      });
      expect(firstWaiting?.customerName).toBe("Customer One");

      await prisma.ticket.update({
        where: { id: firstWaiting!.id },
        data: { status: "SERVING", calledAt: new Date() },
      });

      await page1.reload();
      await expect(
        page1.getByText(/It's your turn/i).first(),
      ).toBeVisible();
      await assertNoHorizontalOverflow(page1);

      await page2.reload();
      await expect(
        page2.getByRole("heading", { name: "You're Next" }),
      ).toBeVisible();

      // Regenerate QR: old joinSlug invalid, existing ticket stays active
      const newJoinSlug = `e2e_new_${suffix}`;
      await prisma.queue.update({
        where: { id: queueId },
        data: { joinSlug: newJoinSlug },
      });

      await page2.goto(`/q/${oldJoinSlug}`);
      await expect(
        page2.getByText(/This code is no longer valid/i),
      ).toBeVisible();

      await page1.reload();
      await expect(
        page1.getByText(/It's your turn/i).first(),
      ).toBeVisible();

      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
      expect(networkErrors).toEqual([]);
    } finally {
      await context1.close();
      await context2.close();
    }
  });
});
