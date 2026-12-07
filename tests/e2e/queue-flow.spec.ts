import { expect, test } from "@playwright/test";

test.describe("Customer & Shop Queue E2E", () => {
  test("shop storefront navigates to barber join page and creates a live ticket", async ({
    page,
  }) => {
    test.setTimeout(60_000);
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (
        msg.type() === "error" &&
        !msg.text().includes("SECURITY WARNING: The SSL modes")
      ) {
        consoleErrors.push(msg.text());
      }
    });

    await page.goto("/s/fade-king");
    await expect(
      page.getByRole("heading", { name: "Fade King Barber Shop" }),
    ).toBeVisible();

    await page
      .getByRole("link", { name: /Join Elena Cruz's queue/i })
      .click();
    await expect(page).toHaveURL(/\/q\/fade-king-elena/, { timeout: 15_000 });

    const nameInput = page.getByLabel(/Your Name/i);
    await nameInput.fill("E2E Guest");
    await page.getByRole("button", { name: /Join Queue/i }).click();

    await expect(page).toHaveURL(/\/t\/[A-Za-z0-9_-]+/, { timeout: 15_000 });
    await expect(page.getByText("E2E Guest")).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test("unauthenticated visitor to /dashboard is redirected to /", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/$/);
  });

  test("closed queue and invalid joinSlug block joins with clear messages", async ({
    page,
  }) => {
    await page.goto("/q/fade-king-teo");
    await expect(
      page.getByText(/This queue isn't taking customers right now/i),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Join Queue/i })).toHaveCount(
      0,
    );

    await page.goto("/q/non-existent-qr-slug-xyz");
    await expect(
      page.getByText(/This code is no longer valid/i),
    ).toBeVisible();
  });
});
