# دليل الاختبارات - منصة الاجتماعيات الرقمية

## E2E Tests (Playwright)

### التشغيل المحلي
```bash
# تثبيت متصلحات Playwright (مرة واحدة)
npx playwright install chromium

# تشغيل جميع الاختبارات
npm run test:e2e

# تشغيل اختبار محدد
npx playwright test tests/e2e/flow1-registration-approval.spec.ts

# وضع headed (مع عرض المتصفح)
npx playwright test --headed

# تقرير HTML
npx playwright show-report
```

### التشغيل في CI (GitHub Actions)
```yaml
# .github/workflows/e2e.yml
name: E2E Tests
on: [push, pull_request]

jobs:
  e2e:
    runs-on: ubuntu-latest
    env:
      DATABASE_URL: ${{ secrets.TEST_DATABASE_URL }}
      NEXTAUTH_SECRET: test-secret-for-ci-only
      NEXTAUTH_URL: http://localhost:3000
      ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
      TEST_INSPECTOR_EMAIL: inspector@education.dz
      TEST_INSPECTOR_PASSWORD: ${{ secrets.TEST_INSPECTOR_PASSWORD }}

    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }

      - name: Install dependencies
        run: npm install --legacy-peer-deps

      - name: Generate Prisma Client
        run: npx prisma generate

      - name: Setup test database
        run: |
          npx prisma db push
          npm run db:seed

      - name: Install Playwright
        run: npx playwright install chromium --with-deps

      - name: Build app
        run: npm run build

      - name: Start app
        run: npm start &
        env:
          PORT: 3000

      - name: Wait for app
        run: npx wait-on http://localhost:3000 --timeout 30000

      - name: Run E2E tests
        run: npx playwright test
        env:
          CI: true
          BASE_URL: http://localhost:3000

      - name: Upload test report
        if: always()
        uses: actions/upload-artifact@v4
        with:
          name: playwright-report
          path: playwright-report/
```

---

## التدفقات المُختبَرة

| رقم | التدفق | الملف | الحالة |
|-----|--------|-------|--------|
| 1 | التسجيل بالدعوة → الانتظار → الموافقة → الدخول | flow1-registration-approval.spec.ts | ✅ |
| 2 | إنشاء انشغال → رد المفتش | flow2-tickets.spec.ts | ✅ |
| 3 | رفع وثيقة → اعتماد المفتش | flow3-documents.spec.ts | ✅ |
| 4 | المساعد الذكي (UI) | flow4-ai-assistant.spec.ts | ✅ |
| 5 | لوحة التحليلات + الأمان | flow5-dashboard-analytics.spec.ts | ✅ |

---

## إضافة اختبارات جديدة

```typescript
// tests/e2e/my-new-flow.spec.ts
import { test, expect } from "@playwright/test";
import { loginAsInspector } from "./helpers";

test.describe("اسم التدفق", () => {
  test("وصف الاختبار", async ({ page }) => {
    await loginAsInspector(page);
    await page.goto("/inspector/some-page");
    await expect(page.getByText("نص متوقع")).toBeVisible();
  });
});
```

---

## متغيرات البيئة للاختبارات

```bash
# .env.test (لا تُضف للـ git)
BASE_URL=http://localhost:3000
TEST_INSPECTOR_EMAIL=inspector@education.dz
TEST_INSPECTOR_PASSWORD=ChangeMe123!
TEST_TEACHER_EMAIL=teacher@test.dz
TEST_TEACHER_PASSWORD=TestPass1!
```
