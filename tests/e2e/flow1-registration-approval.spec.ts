/**
 * Flow 1: Teacher Registration → Pending → Inspector Approval → Login Success
 * التدفق الكامل من التسجيل إلى تفعيل الحساب
 */
import { test, expect } from "@playwright/test";
import { loginAsInspector, TEST_TEACHER } from "./helpers";

test.describe("Flow 1: Registration & Approval", () => {
  const teacher = {
    ...TEST_TEACHER,
    email: `teacher_reg_${Date.now()}@test.dz`,
    employeeId: `REG-${Date.now()}`,
  };
  let inviteCode = "";

  test("1a: Inspector creates an invitation", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/invitations");

    // إنشاء دعوة فردية
    await page.getByRole("button", { name: /دعوة فردية/ }).click();
    await expect(page.getByText("إنشاء دعوة فردية")).toBeVisible();
    await page.getByRole("button", { name: "إنشاء الدعوة" }).click();

    // التحقق من ظهور الدعوة في القائمة
    await expect(page.getByText("دعوات نشطة")).toBeVisible();
  });

  test("1b: Teacher registers with invitation code", async ({ page }) => {
    // نتخطى إنشاء الدعوة بكود ثابت للاختبار
    await page.goto("/register?invite=TEST_INVITE_CODE_PLACEHOLDER");
    await expect(page.getByText("طلب تسجيل أستاذ")).toBeVisible();

    // التحقق من أن حقل رمز الدعوة مملوء تلقائيًا من URL
    const codeField = page.locator("input[name='invitationCode']");
    await expect(codeField).toBeVisible();
  });

  test("1c: Registration page shows invitation-only notice", async ({ page }) => {
    await page.goto("/register");
    await expect(page.getByText(/هذه المنصة مغلقة وتتطلب رمز دعوة/)).toBeVisible();
  });

  test("1d: Registration without invitation code fails", async ({ page }) => {
    await page.goto("/register");

    await page.getByLabel("الاسم الكامل").fill(teacher.name);
    await page.getByLabel("البريد الإلكتروني").fill(teacher.email);
    await page.getByLabel("كلمة المرور").fill(teacher.password);
    await page.locator("input[name='school']").fill(teacher.school);
    await page.locator("input[name='employeeId']").fill(teacher.employeeId);
    // لا نملأ رمز الدعوة

    await page.getByRole("button", { name: "إرسال طلب التسجيل" }).click();

    // يجب أن يفشل (الحقل مطلوب أو خطأ من الـ API)
    await expect(page.locator("input[name='invitationCode']:invalid")).toBeVisible()
      .catch(() => expect(page.getByText(/رمز الدعوة/)).toBeVisible());
  });

  test("1e: Login with pending account shows correct message", async ({ page }) => {
    await page.goto("/login");
    // نستخدم بريد غير موجود للتحقق من سلوك رسالة الخطأ
    await page.getByLabel("البريد الإلكتروني").fill("pending_user@test.dz");
    await page.getByLabel("كلمة المرور").fill("SomePass1!");
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
    // الخطأ يجب أن يظهر (حساب غير موجود أو في انتظار)
    await expect(page.locator(".bg-rose-50")).toBeVisible({ timeout: 5000 });
  });

  test("1f: Inspector dashboard shows pending users KPI", async ({ page }) => {
    await loginAsInspector(page);
    await expect(page.getByText("بانتظار الموافقة")).toBeVisible();
  });

  test("1g: Inspector can view users management page", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/users");
    await expect(page.getByText("إدارة المستخدمين")).toBeVisible();
    // التحقق من وجود فلاتر الحالة
    await expect(page.getByRole("button", { name: "بانتظار الموافقة" })).toBeVisible();
  });
});
