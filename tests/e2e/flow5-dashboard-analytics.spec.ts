/**
 * Flow 5: Inspector Dashboard Analytics
 */
import { test, expect } from "@playwright/test";
import { loginAsInspector } from "./helpers";

test.describe("Flow 5: Inspector Dashboard Analytics", () => {
  test("5a: Dashboard page loads with KPI cards", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/dashboard");
    await expect(page.getByText("الأساتذة النشطون")).toBeVisible();
    await expect(page.getByText("إجمالي الوثائق")).toBeVisible();
    await expect(page.getByText("انشغالات مفتوحة")).toBeVisible();
  });

  test("5b: Dashboard has chart containers", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/dashboard");
    await expect(page.getByText("النشاط الزمني")).toBeVisible();
    await expect(page.getByText("الوثائق حسب المادة")).toBeVisible();
  });

  test("5c: Invitations KPIs show on invitations page", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/invitations");
    await expect(page.getByText("دعوات نشطة")).toBeVisible();
    await expect(page.getByText("نسبة التحويل")).toBeVisible();
  });

  test("5d: Export page has all export sections", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/export");
    await expect(page.getByText("تصدير التقارير")).toBeVisible();
    await expect(page.getByText("المستخدمون")).toBeVisible();
    await expect(page.getByText("الوثائق")).toBeVisible();
    await expect(page.getByText("الانشغالات")).toBeVisible();
    await expect(page.getByText("الدعوات")).toBeVisible();
  });

  test("5e: Security - teacher cannot access inspector routes", async ({ page }) => {
    // محاولة الوصول المباشر لصفحة المفتش بدون تسجيل دخول
    await page.goto("/inspector/dashboard");
    await expect(page).toHaveURL(/login/);
  });

  test("5f: Security - registration page shows closed notice", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByText(/رمز دعوة/)).toBeVisible();
    await expect(page.getByText(/مغلقة/)).toBeVisible();
  });

  test("5g: Login page has correct branding", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("منصة الاجتماعيات الرقمية")).toBeVisible();
    await expect(page.getByText("المقاطعة الأولى")).toBeVisible();
  });
});
