import { test, expect } from "@playwright/test";

test.describe("Smoke tests", () => {
  test("login page loads and shows heading", async ({ page }) => {
    await page.goto("/login");
    await expect(
      page.getByText("Welcome back to PayShield")
    ).toBeVisible();
  });

  test("signup page loads and shows heading", async ({ page }) => {
    await page.goto("/signup");
    await expect(
      page.getByText("Create your PayShield account")
    ).toBeVisible();
  });
});
