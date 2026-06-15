# منصة الاجتماعيات الرقمية - المقاطعة الأولى ورقلة

نظام إدارة تربوي مغلق (Closed Educational Operations System) لأساتذة مادة الاجتماعيات
(تاريخ، جغرافيا، تربية مدنية) بالمقاطعة الأولى للتعليم المتوسط - ولاية ورقلة، تحت إشراف المفتش.

## المكدس التقني (Stack)

- **Next.js 14** (App Router) + TypeScript + Tailwind CSS (RTL)
- **tRPC v10** لطبقة الـ API
- **Prisma** + SQLite (قابل للتبديل إلى PostgreSQL عبر `DATABASE_URL`)
- **NextAuth** (Credentials Provider) للمصادقة
- **Recharts** للرسوم البيانية
- **Claude API** (claude-sonnet-4-6) لوحدة المساعد الذكي

## التشغيل المحلي

```bash
# 1. تثبيت الاعتمادات
npm install --legacy-peer-deps

# 2. تهيئة ملف البيئة (.env موجود مسبقًا، عدّل القيم)
# NEXTAUTH_SECRET, ANTHROPIC_API_KEY

# 3. توليد Prisma Client وإنشاء قاعدة البيانات
npx prisma generate
npm run db:push

# 4. إنشاء حساب المفتش الأول
npm run db:seed
# البريد: inspector@education.dz
# كلمة المرور: ChangeMe123! (غيّرها فورًا)

# 5. تشغيل المشروع
npm run dev
```

> ملاحظة: إذا واجهت خطأ في `prisma generate` بسبب حجب `binaries.prisma.sh`،
> شغّل الأمر من شبكة عادية بدون قيود على الدومينات.

## بنية المشروع

```
src/
├── app/
│   ├── login/  register/  pending-approval/
│   ├── teacher/
│   │   ├── dashboard/  documents/  ai-assistant/  tickets/  notifications/
│   └── inspector/
│       ├── dashboard/  users/  tickets/  documents/  notifications/
├── components/
│   ├── ui/core.tsx                # Card, Badge, Button, KpiCard...
│   ├── layout/app-shell.tsx        # الشريط الجانبي + التخطيط
│   ├── tickets/ticket-thread.tsx   # عرض/الرد على انشغال (مشترك)
│   └── notifications/
├── server/
│   ├── auth.ts        # NextAuth + فحص status === ACTIVE
│   ├── db.ts           # Prisma client singleton
│   ├── helpers.ts       # audit log + notifications
│   └── api/
│       ├── trpc.ts       # RBAC middlewares
│       ├── root.ts        # دمج الـ routers
│       └── routers/
│           ├── users.ts        # تسجيل + موافقة/رفض
│           ├── tickets.ts       # نظام الانشغالات (بديل المنتدى)
│           ├── documents.ts     # وثائق + اعتماد
│           ├── ai.ts             # المساعد الذكي (Claude API)
│           ├── analytics.ts      # تحليلات لوحة المفتش
│           └── notifications.ts
└── middleware.ts   # حماية المسارات حسب الدور والحالة
```

## القواعد الأمنية الأساسية

- لا تسجيل مفتوح: كل حساب يبدأ بحالة `PENDING` ولا يُسمح له بتسجيل الدخول حتى الموافقة.
- RBAC على مستوى الخادم عبر `protectedProcedure` و `inspectorProcedure`.
- لا منتدى: كل التواصل عبر نظام Tickets فقط.
- سجل تدقيق (`AuditLog`) لكل عملية حساسة.
- حد يومي (20) لاستدعاءات المساعد الذكي لكل أستاذ.

## التوسع المستقبلي

- نموذج `District` لدعم عدة مقاطعات/مفتشين.
- الانتقال إلى PostgreSQL (Supabase/Neon).
- تخزين ملفات الوثائق في S3/Cloud Storage.
- Redis cache لتحليلات لوحة المفتش.
