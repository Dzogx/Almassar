/**
 * Flow 4: AI Assistant - UI verification
 */
import { test, expect } from "@playwright/test";
import { loginAsInspector } from "./helpers";

test.describe("Flow 4: AI Assistant", () => {
  test("4a: AI assistant requires auth", async ({ page }) => {
    await page.goto("/teacher/ai-assistant");
    await expect(page).toHaveURL(/login/);
  });

  test("4b: Inspector dashboard has navigation to all sections", async ({ page }) => {
    await loginAsInspector(page);
    await expect(page.getByRole("link", { name: "الانشغالات" })).toBeVisible();
    await expect(page.getByRole("link", { name: "الوثائق" })).toBeVisible();
    await expect(page.getByRole("link", { name: "الدعوات" })).toBeVisible();
    await expect(page.getByRole("link", { name: "تصدير التقارير" })).toBeVisible();
  });
});
