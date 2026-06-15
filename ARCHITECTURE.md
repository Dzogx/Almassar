# وثيقة المعمارية - منصة الاجتماعيات الرقمية

## نظرة عامة

منصة Next.js 14 App Router monorepo بمعمارية Clean Architecture.
نظام إدارة تربوي مغلق لـ 50-150 مستخدم في مقاطعة تعليمية واحدة.

```
┌──────────────────────────────────────────────────────────────────┐
│                    Browser (RTL Arabic UI)                        │
│           Teacher Portal │ Inspector Dashboard │ Auth             │
└──────────────────────────────┬───────────────────────────────────┘
                               │ HTTPS
┌──────────────────────────────▼───────────────────────────────────┐
│              Next.js 14 App Router (Edge Runtime)                 │
│  Middleware: SecurityHeaders │ RBAC │ Session Invalidation        │
└────────┬──────────────────────────────────────────┬──────────────┘
         │ tRPC Batch HTTP                           │ NextAuth JWT
┌────────▼──────────────────┐              ┌────────▼──────────────┐
│      API Layer (tRPC)      │              │    Auth Layer          │
│  users │ tickets │ docs    │              │ bcrypt │ JWT │ Cookies │
│  ai │ analytics │ invit.   │              │ Session Invalidation   │
│  notifications │ export    │              └───────────────────────┘
└────────┬──────────────────┘
         │
┌────────▼──────────────────┐   ┌──────────────────────────────────┐
│     Service Layer          │   │     External Services             │
│  helpers.ts (notify/audit) │   │  Claude API (AI Assistant)        │
│  invitations.ts            │   │  Upstash Redis (Rate Limiting)    │
│  email.ts (Nodemailer)     │   │  Sentry (Error Monitoring)        │
│  rate-limit.ts             │   │  SMTP (Email Notifications)       │
│  export.ts (PDF/Excel)     │   │  Vercel Blob (File Storage)       │
└────────┬──────────────────┘   └──────────────────────────────────┘
         │ Prisma ORM
┌────────▼──────────────────┐
│    Data Layer              │
│    PostgreSQL (Neon/       │
│    Supabase/VPS)           │
│                            │
│  Tables:                   │
│  User, Invitation,         │
│  InvitationRedemption,     │
│  Ticket, TicketResponse,   │
│  Document, Notification,   │
│  AuditLog                  │
└────────────────────────────┘
```

## هيكل الملفات

```
src/
├── app/                          # Next.js App Router
│   ├── api/
│   │   ├── auth/[...nextauth]/   # NextAuth API
│   │   └── trpc/[trpc]/          # tRPC API Handler
│   ├── login/                    # صفحة تسجيل الدخول
│   ├── register/                  # طلب تسجيل (يتطلب دعوة)
│   ├── pending-approval/          # صفحة انتظار الموافقة
│   ├── teacher/                   # مساحة الأستاذ (محمية)
│   │   ├── layout.tsx             # AppShell wrapper
│   │   ├── dashboard/
│   │   ├── documents/[id]/
│   │   ├── documents/new/
│   │   ├── ai-assistant/
│   │   ├── tickets/[id]/
│   │   ├── tickets/new/
│   │   └── notifications/
│   └── inspector/                 # مساحة المفتش (محمية + inspector-only)
│       ├── layout.tsx
│       ├── dashboard/             # KPIs + Charts
│       ├── users/                 # إدارة المستخدمين
│       ├── invitations/           # نظام الدعوات ✨ جديد
│       ├── tickets/[id]/
│       ├── documents/
│       ├── export/                # تصدير PDF/Excel ✨ جديد
│       └── notifications/
├── components/
│   ├── ui/
│   │   ├── core.tsx               # Card, Button, Badge, KpiCard, Pagination
│   │   ├── skeleton.tsx           # Loading Skeletons ✨ جديد
│   │   └── error-boundary.tsx     # React Error Boundary ✨ جديد
│   ├── layout/
│   │   └── app-shell.tsx          # Sidebar + Topbar (role-based nav)
│   ├── tickets/
│   │   └── ticket-thread.tsx      # عرض/رد (مشترك)
│   └── notifications/
│       └── notifications-list.tsx
├── server/
│   ├── auth.ts                    # NextAuth config + session invalidation
│   ├── db.ts                      # Prisma singleton
│   ├── helpers.ts                  # audit() + notify()
│   └── api/
│       ├── trpc.ts                 # RBAC middlewares
│       ├── trpc-context.ts
│       ├── root.ts                 # Root router
│       └── routers/
│           ├── users.ts            # ✅ Invitation-required registration
│           ├── invitations.ts      # ✨ جديد - Invitation System
│           ├── tickets.ts          # + Search + Pagination
│           ├── documents.ts        # + Search + Pagination
│           ├── ai.ts               # + Prompt injection protection
│           ├── analytics.ts
│           ├── notifications.ts
│           └── export.ts           # ✨ جديد - Data for PDF/Excel
└── lib/
    ├── trpc.ts                     # React client
    ├── ai.ts                       # Claude API helper
    ├── rate-limit.ts               # ✨ Upstash Redis rate limiting
    ├── invitations.ts              # ✨ Invitation utilities
    ├── email.ts                    # ✨ Nodemailer email service
    └── export.ts                   # ✨ PDF (jsPDF) + Excel (XLSX)
```

## نموذج البيانات (Data Model)

### علاقات رئيسية:
```
User ─── [1:N] ──→ Document (أستاذ ← وثائق)
User ─── [1:N] ──→ Ticket (أستاذ ← انشغالات)
User ─── [1:N] ──→ Notification
User ─── [1:N] ──→ AuditLog
User ─── [1:N] ──→ Invitation (مفتش ← دعوات)
User ─── [1:1] ──→ Invitation (أستاذ ← دعوة استُخدمت)
Invitation ─── [1:N] ──→ InvitationRedemption (دعوة ← سجلات استخدام)
Ticket ─── [1:N] ──→ TicketResponse
```

## قرارات معمارية رئيسية

| القرار | السبب |
|--------|-------|
| tRPC بدل REST | Type-safety كاملة من الخادم للعميل |
| JWT بدل Database sessions | لا overhead على قاعدة البيانات، لكن مع sessionVersion للإبطال |
| Invitation-Only | متطلب أمني أساسي - منع الوصول غير المصرح |
| Ticket بدل Forum | التواصل الرسمي والمُراقَب بدل النقاشات المفتوحة |
| SQLite → PostgreSQL | قاعدة إنتاجية حقيقية مع indexes و ACID compliance |
| Upstash Redis | Rate limiting بدون إدارة Redis server |
| Client-side PDF/Excel | لا تحميل على الخادم، يعمل مباشرة في المتصفح |
