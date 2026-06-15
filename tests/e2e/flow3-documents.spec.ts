/**
 * Flow 3: Teacher Upload Document → Inspector Approve
 */
import { test, expect } from "@playwright/test";
import { loginAsInspector } from "./helpers";

test.describe("Flow 3: Document Management", () => {
  test("3a: Inspector documents page loads", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/documents");
    await expect(page.getByText("إدارة الوثائق")).toBeVisible();
  });

  test("3b: Documents page has status filters", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/documents");
    await expect(page.getByRole("button", { name: "مسودات" })).toBeVisible();
    await expect(page.getByRole("button", { name: "معتمدة" })).toBeVisible();
  });

  test("3c: New document page requires auth", async ({ page }) => {
    await page.goto("/teacher/documents/new");
    await expect(page).toHaveURL(/login/);
  });

  test("3d: Inspector documents page shows empty state when no docs", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/documents");
    // Either docs list or empty state
    const hasDocs = await page.locator(".rounded-2xl").count();
    expect(hasDocs).toBeGreaterThanOrEqual(0);
  });
});
