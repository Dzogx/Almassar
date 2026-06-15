# دليل العمليات - منصة الاجتماعيات الرقمية

## الإجراءات اليومية

### مراقبة الصحة (Health Check)
```bash
# حالة PM2 (VPS)
pm2 status
pm2 logs almassar --lines 50

# عدد المستخدمين والطلبات المعلقة
psql -U almassar -c "
SELECT
  status,
  COUNT(*) as count
FROM \"User\"
GROUP BY status;
"
```

### مراقبة Sentry
- لوحة تحكم Sentry: sentry.io → almassar project
- تحقق يومي من الأخطاء الجديدة
- ضبط تنبيهات بريد للأخطاء فوق حد معين (≥10/ساعة)

---

## إدارة المستخدمين

### إضافة مفتش جديد
```bash
# عبر psql مباشرة (مؤقت - حتى يُبنى UI لذلك)
psql -U almassar

INSERT INTO "User" (id, name, email, password, role, district, school, "employeeId", status, "sessionVersion")
VALUES (
  gen_random_uuid(),
  'اسم المفتش',
  'email@domain.dz',
  '$2a$12$HASH_GENERATED_BY_bcrypt',  -- ولّد الـ hash مسبقًا
  'INSPECTOR'::"Role",
  'المقاطعة الأولى ورقلة',
  'مقر المفتشية',
  'INSP-0002',
  'ACTIVE'::"UserStatus",
  0
);
```

توليد hash لكلمة المرور:
```bash
node -e "const bcrypt = require('bcryptjs'); bcrypt.hash('PASSWORD', 12).then(h => console.log(h))"
```

### إبطال جميع جلسات مستخدم فورًا
```sql
UPDATE "User"
SET "sessionVersion" = "sessionVersion" + 1
WHERE id = 'USER_ID';
```

### إبطال جميع الجلسات (حالة طوارئ)
```bash
# تغيير NEXTAUTH_SECRET في .env يُبطل جميع JWTs
# ثم إعادة تشغيل التطبيق
pm2 restart almassar
```

---

## إدارة الدعوات (Inspector UI)

### دورة حياة الدعوة
```
إنشاء (ACTIVE) → استخدام (→ USED عند استنفاد) أو
إنشاء (ACTIVE) → انتهاء تلقائي (EXPIRED) أو
إنشاء (ACTIVE) → إلغاء يدوي (REVOKED)
```

### مهام دورية (Cron)
```bash
# تحديث حالة الدعوات المنتهية (يحدث تلقائيًا عند كل جلب للقائمة)
# لكن يمكن تشغيله يدويًا:
psql -U almassar -c "
UPDATE \"Invitation\"
SET status = 'EXPIRED'
WHERE status = 'ACTIVE' AND \"expiresAt\" < NOW();
"
```

---

## تحديث التطبيق (Deployment Update)

### Vercel (تلقائي)
```bash
git push origin main  # يُشغّل Vercel CI/CD تلقائيًا
```

### VPS (يدوي)
```bash
cd /home/almassar/almassar

# سحب التحديثات
git pull origin main

# تثبيت اعتمادات جديدة (إن وُجدت)
npm install --legacy-peer-deps

# إعادة توليد Prisma client
npx prisma generate

# تطبيق تغييرات Schema (إن وُجدت)
npx prisma migrate deploy

# إعادة البناء
npm run build

# إعادة التشغيل (zero-downtime مع PM2)
pm2 reload almassar
```

---

## تشخيص المشكلات الشائعة

### المشكلة: مستخدم يشكو من "انتهت جلسته" باستمرار
```bash
# تحقق من sessionVersion
psql -c "SELECT \"sessionVersion\", status FROM \"User\" WHERE email = 'USER_EMAIL';"
# إذا كان sessionVersion مرتفعًا: تحقق من AuditLog للحساب
psql -c "SELECT action, meta, \"createdAt\" FROM \"AuditLog\" WHERE \"userId\" = 'USER_ID' ORDER BY \"createdAt\" DESC LIMIT 10;"
```

### المشكلة: بطء في التحميل
```bash
# تحقق من EXPLAIN ANALYZE على الاستعلامات البطيئة
psql -c "EXPLAIN ANALYZE SELECT * FROM \"Ticket\" WHERE \"createdById\" = 'ID' AND status = 'OPEN';"
# يجب أن يستخدم index scan وليس seq scan
```

### المشكلة: فشل إرسال البريد الإلكتروني
```bash
# تحقق من SMTP credentials
node -e "
const nodemailer = require('nodemailer');
const t = nodemailer.createTransport({host:'smtp.gmail.com',port:587,auth:{user:'EMAIL',pass:'PASS'}});
t.verify().then(() => console.log('✅ SMTP OK')).catch(console.error);
"
```

### المشكلة: Rate limiting يحجب مستخدمين شرعيين
```bash
# مسح rate limit لـ IP محدد في Upstash Console
# أو مؤقتًا: تعطيل UPSTASH_REDIS_REST_URL في .env ثم إعادة التشغيل
```

---

## مقاييس الأداء المستهدفة

| المقياس | الهدف |
|---------|-------|
| Time to First Byte (TTFB) | < 300ms |
| Largest Contentful Paint (LCP) | < 2.5s |
| API Response (P95) | < 500ms |
| DB Query (P95) | < 100ms |
| Uptime | ≥ 99.5% |

---

## جداول الصيانة الدورية

| المهمة | التكرار | المسؤول |
|--------|---------|---------|
| مراجعة سجل التدقيق | أسبوعي | المفتش |
| تنظيف الإشعارات القديمة (> 90 يوم) | شهري | النظام |
| فحص صلاحية الدعوات المنتهية | تلقائي | النظام |
| تحديث الاعتمادات npm | شهري | المطور |
| مراجعة أخطاء Sentry | يومي | المطور |
| اختبار النسخة الاحتياطية (Restore test) | شهري | المطور |
| تغيير كلمات المرور | سنوي | جميع المستخدمين |

---

## إجراء تنظيف قاعدة البيانات (شهري)
```sql
-- حذف الإشعارات المقروءة القديمة (> 90 يوم)
DELETE FROM "Notification"
WHERE read = true AND "createdAt" < NOW() - INTERVAL '90 days';

-- حذف سجلات التدقيق القديمة جدًا (> 1 سنة) - اختياري
-- DELETE FROM "AuditLog" WHERE "createdAt" < NOW() - INTERVAL '1 year';

-- إحصاء حجم الجداول
SELECT
  relname as table_name,
  pg_size_pretty(pg_total_relation_size(relid)) as size
FROM pg_catalog.pg_statio_user_tables
ORDER BY pg_total_relation_size(relid) DESC;
```
