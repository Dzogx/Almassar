# وثيقة الأمان - منصة الاجتماعيات الرقمية

## نموذج التهديد (Threat Model)

المنصة موجهة لـ 50-150 مستخدم في مقاطعة تعليمية واحدة.
المهاجمون المحتملون: مستخدمون غير مصرح لهم، أساتذة سابقون، محاولات آلية.

---

## طبقات الحماية المُنفَّذة

### 1. نظام الدعوات (Invitation-Only Access)
- لا يمكن لأي شخص إنشاء حساب بدون رمز دعوة صادر من المفتش
- رموز الدعوة مُولَّدة بـ `crypto.randomBytes(32)` (256 bits entropy - غير قابلة للتخمين)
- كل دعوة لها تاريخ انتهاء + حد استخدام + حالة (يمنع إعادة الاستخدام)
- للدعوات الفردية: التحقق من أن البريد يطابق المُحدَّد في الدعوة

### 2. المصادقة (Authentication)
- bcrypt cost factor: 12 (مقاوم لـ brute-force)
- NextAuth JWT strategy مع maxAge: 8 ساعات
- Cookies: httpOnly, sameSite: lax, secure: true (في الإنتاج)
- كلمة المرور تتطلب: 8 أحرف + حرف كبير + رقم

### 3. إبطال الجلسات الفوري (Session Invalidation)
- حقل `sessionVersion` في جدول User
- عند تعطيل/رفض حساب: `sessionVersion += 1`
- في كل JWT callback: مقارنة `token.sessionVersion` مع قاعدة البيانات
- إذا تغيّر: إبطال الجلسة فورًا (حتى قبل انتهاء الـ JWT)

### 4. التحكم في الصلاحيات (RBAC)
```
publicProcedure   → متاح للجميع (تسجيل الدخول/الدعوة)
protectedProcedure → مستخدم نشط فقط (ACTIVE)
inspectorProcedure → مفتش فقط (role === INSPECTOR)
```
جميع الفحوصات تتم على **الخادم** - لا يمكن تجاوزها من الواجهة.

### 5. Rate Limiting (Upstash Redis)
| Endpoint | الحد |
|----------|------|
| Login | 10 محاولات / دقيقة / IP |
| Registration | 3 طلبات / 5 دقائق / IP |
| Invitations (إنشاء) | 20 / ساعة / مستخدم |
| AI Requests | 30 / ساعة / مستخدم |
| AI Daily (أستاذ) | 20 / يوم / مستخدم |

### 6. Security Headers (جميع الاستجابات)
```
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Content-Security-Policy: [تقييد مصادر JS/CSS/Fonts/Connections]
```

### 7. حماية AI من Prompt Injection
- تعقيم (sanitize) جميع مدخلات المستخدم قبل إرسالها للـ API
- إزالة: "ignore previous instructions", roleplay triggers, system prompt exposure
- حدود طول صارمة: موضوع (200)، ملاحظات (500)، محتوى (5000)
- System prompt يُذكّر Claude بدوره التربوي المحدود

### 8. التحقق من المدخلات (Input Validation)
- جميع الـ tRPC procedures تستخدم Zod schemas
- حدود طول صارمة على جميع الحقول
- Content type validation على رفع الملفات
- فحص MIME type على مستوى الخادم

### 9. سجل التدقيق (Audit Log)
عمليات مُسجَّلة: USER_REGISTERED, USER_APPROVED, USER_REJECTED, USER_STATUS_CHANGED,
DOCUMENT_APPROVED, DOCUMENT_DELETED, TICKET_RESOLVED, TICKET_ASSIGNED,
INVITATION_CREATED, INVITATION_BULK_CREATED, INVITATION_REVOKED, INVITATION_DELETED,
AI_GENERATE_LESSON, AI_GENERATE_EXAM, AI_IMPROVE_CONTENT

---

## متغيرات البيئة الحساسة

| المتغير | الحساسية | الإجراء المطلوب |
|---------|---------|----------------|
| DATABASE_URL | 🔴 عالية | لا تُشارك مطلقًا، دوّر كل 6 أشهر |
| NEXTAUTH_SECRET | 🔴 عالية | 64 بايت عشوائي، لا تُشارك |
| ANTHROPIC_API_KEY | 🔴 عالية | دوّر عند أي اختراق مشتبه |
| UPSTASH_REDIS_REST_TOKEN | 🟡 متوسطة | يمكن إعادة التوليد |
| SMTP_PASS | 🟡 متوسطة | استخدم App Password لا كلمة المرور الرئيسية |

توليد NEXTAUTH_SECRET:
```bash
openssl rand -base64 64
```

---

## نقاط الضعف المتبقية (Residual Risks)

| المخاطرة | الاحتمال | التأثير | التخفيف المُطبَّق |
|---------|---------|---------|------------------|
| اختراق حساب مفتش | منخفض | عالٍ | 2FA (مُوصى به مستقبلًا) |
| استغلال Prisma SQL injection | منخفض جدًا | عالٍ | Prisma ORM يمنعه تلقائيًا |
| Prompt injection متقدم | منخفض | منخفض | Sanitization + حدود طول |
| DDoS | متوسط | متوسط | Rate limiting + Cloudflare (موصى به) |
| تسرب بيانات DB | منخفض | عالٍ | SSL/TLS + قاعدة بيانات مُدارة |

---

## إجراءات الاستجابة للحوادث

### عند اشتباه باختراق حساب:
1. تعطيل الحساب فورًا: Inspector → Users → Disable
2. يُبطل sessionVersion الجلسات الحالية تلقائيًا
3. مراجعة AuditLog للحساب المشتبه به

### عند اشتباه بثغرة في API:
1. تغيير NEXTAUTH_SECRET فورًا → يُبطل جميع الجلسات
2. تغيير ANTHROPIC_API_KEY إذا كان AI endpoint المتأثر
3. تحليل سجلات Sentry و rate limiting logs

### عند اختراق قاعدة البيانات:
1. تغيير DATABASE_URL فورًا
2. إعادة بناء قاعدة البيانات من آخر نسخة احتياطية
3. إخطار جميع المستخدمين وإعادة ضبط كلمات المرور
