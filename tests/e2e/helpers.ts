/**
 * E2E Test Helpers - shared utilities
 */
import { type Page, expect } from "@playwright/test";

export const TEST_INSPECTOR = {
  email: process.env.TEST_INSPECTOR_EMAIL ?? "inspector@education.dz",
  password: process.env.TEST_INSPECTOR_PASSWORD ?? "ChangeMe123!",
};

export const TEST_TEACHER = {
  email: process.env.TEST_TEACHER_EMAIL ?? `teacher_e2e_${Date.now()}@test.dz`,
  password: "TestTeacher1!",
  name: "أستاذ اختبار E2E",
  school: "متوسطة الاختبار",
  employeeId: `E2E-${Date.now()}`,
};

/**
 * تسجيل دخول المفتش وحفظ الحالة
 */
export async function loginAsInspector(page: Page) {
  await page.goto("/login");
  await page.getByLabel("البريد الإلكتروني").fill(TEST_INSPECTOR.email);
  await page.getByLabel("كلمة المرور").fill(TEST_INSPECTOR.password);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/inspector\/dashboard/, { timeout: 15_000 });
}

/**
 * تسجيل دخول أستاذ
 */
export async function loginAsTeacher(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.getByLabel("كلمة المرور").fill(password);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/teacher\/dashboard/, { timeout: 15_000 });
}

/**
 * إنشاء دعوة عبر API مباشرة (تجاوز الـ UI لتسريع الاختبارات)
 */
export async function createInvitationCode(page: Page): Promise<string> {
  // استخدام الـ API endpoint مباشرة
  const response = await page.request.post("/api/trpc/invitations.createIndividual", {
    data: {
      json: { expiresInDays: 1, sendEmail: false },
    },
    headers: { "Content-Type": "application/json" },
  });
  const body = await response.json();
  return body?.result?.data?.json?.invitation?.code ?? "";
}
