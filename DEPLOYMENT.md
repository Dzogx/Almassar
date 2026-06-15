# دليل النشر - منصة الاجتماعيات الرقمية

## A) النشر على Vercel (موصى به)

### المتطلبات المسبقة
- حساب Vercel (vercel.com)
- قاعدة بيانات PostgreSQL (Neon أو Supabase - مجاني)
- حساب Upstash Redis للـ Rate Limiting (مجاني)
- مفتاح Anthropic API

### خطوات النشر

**1. إنشاء قاعدة بيانات PostgreSQL**

**Neon (موصى به):**
```
1. https://neon.tech → إنشاء مشروع جديد
2. نسخ: Connection string (DATABASE_URL)
3. نسخ: Direct connection string (DIRECT_URL)
```

**Supabase:**
```
1. https://supabase.com → إنشاء مشروع جديد
2. Settings → Database → Connection string
3. DATABASE_URL = Connection pooling URL (port 6543)
4. DIRECT_URL = Direct connection URL (port 5432)
```

**2. إنشاء Upstash Redis**
```
1. https://upstash.com → Create Database → Redis
2. نسخ: UPSTASH_REDIS_REST_URL
3. نسخ: UPSTASH_REDIS_REST_TOKEN
```

**3. إنشاء مستودع GitHub**
```bash
git init
git add .
git commit -m "initial: منصة الاجتماعيات الرقمية"
git remote add origin https://github.com/YOUR_USERNAME/almassar.git
git push -u origin main
```

**4. الربط مع Vercel**
```
1. vercel.com → Add New Project → Import Git Repository
2. اختر المستودع
3. Framework Preset: Next.js (يكتشف تلقائيًا)
```

**5. ضبط متغيرات البيئة في Vercel**
```
Settings → Environment Variables → أضف:

DATABASE_URL        = <Neon/Supabase pooling URL>
DIRECT_URL          = <Neon/Supabase direct URL>
NEXTAUTH_SECRET     = <openssl rand -base64 64>
NEXTAUTH_URL        = https://your-app.vercel.app
ANTHROPIC_API_KEY   = sk-ant-...
UPSTASH_REDIS_REST_URL   = https://...upstash.io
UPSTASH_REDIS_REST_TOKEN = ...
SMTP_HOST           = smtp.gmail.com (اختياري)
SMTP_PORT           = 587
SMTP_USER           = your@gmail.com
SMTP_PASS           = app_password
SMTP_FROM           = "منصة الاجتماعيات <your@gmail.com>"
```

**6. إنشاء قاعدة البيانات وحساب المفتش**
```bash
# محليًا مع DATABASE_URL الإنتاجي
DATABASE_URL="<production_url>" npx prisma db push
DATABASE_URL="<production_url>" npm run db:seed
```

**7. النشر**
```
vercel.com → Deploy (يحدث تلقائيًا عند كل push)
```

---

## B) النشر على VPS (Ubuntu 22.04)

### 1. تجهيز الخادم
```bash
# تحديث النظام
sudo apt update && sudo apt upgrade -y

# Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Nginx
sudo apt install -y nginx

# PM2 (process manager)
sudo npm install -g pm2

# Certbot (SSL)
sudo apt install -y certbot python3-certbot-nginx
```

### 2. إعداد PostgreSQL
```bash
sudo -u postgres psql

-- في psql:
CREATE USER almassar WITH PASSWORD 'STRONG_PASSWORD_HERE';
CREATE DATABASE almassar OWNER almassar;
GRANT ALL PRIVILEGES ON DATABASE almassar TO almassar;
\q

# DATABASE_URL = postgresql://almassar:STRONG_PASSWORD_HERE@localhost:5432/almassar
```

### 3. نشر التطبيق
```bash
# إنشاء مستخدم للتطبيق
sudo useradd -m -s /bin/bash almassar
sudo su - almassar

# Clone المشروع
git clone https://github.com/YOUR_USERNAME/almassar.git
cd almassar

# تثبيت الاعتمادات
npm install --legacy-peer-deps

# ملف البيئة
nano .env
# أضف جميع متغيرات البيئة

# توليد Prisma Client
npx prisma generate

# إنشاء قاعدة البيانات
npx prisma db push

# إنشاء حساب المفتش
npm run db:seed

# بناء التطبيق
npm run build

# تشغيل مع PM2
pm2 start npm --name "almassar" -- start
pm2 save
pm2 startup
```

### 4. إعداد Nginx
```nginx
# /etc/nginx/sites-available/almassar
server {
    listen 80;
    server_name your-domain.dz www.your-domain.dz;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
        proxy_read_timeout 86400;
    }

    # رفع الملفات - حد الحجم
    client_max_body_size 15M;
}
```

```bash
sudo ln -s /etc/nginx/sites-available/almassar /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# SSL
sudo certbot --nginx -d your-domain.dz -d www.your-domain.dz
```

---

## C) إعداد قاعدة البيانات (PostgreSQL)

### Migration عند التحديثات
```bash
# في كل تحديث يغير الـ schema
npx prisma migrate deploy   # إنتاج
npx prisma db push          # تطوير (بدون migration files)
```

### فحص الاتصال
```bash
npx prisma db pull          # يقرأ schema من قاعدة البيانات
npx prisma studio           # واجهة مرئية لقاعدة البيانات
```

---

## D) استراتيجية النسخ الاحتياطي

### Neon / Supabase
كلاهما يوفر:
- نسخ احتياطي يومي تلقائي
- Point-in-Time Recovery (PITR)
- تحقق من تفعيله في لوحة التحكم

### VPS - PostgreSQL
```bash
# نص نسخ احتياطي يومي (احفظه في /home/almassar/backup.sh)
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/home/almassar/backups"
mkdir -p $BACKUP_DIR

# نسخ قاعدة البيانات
pg_dump -U almassar -h localhost almassar | gzip > "$BACKUP_DIR/db_$DATE.sql.gz"

# الاحتفاظ بآخر 30 نسخة فقط
ls -t $BACKUP_DIR/db_*.sql.gz | tail -n +31 | xargs -r rm

echo "✅ نسخة احتياطية: $BACKUP_DIR/db_$DATE.sql.gz"

# تشغيل تلقائي كل يوم الساعة 2 صباحًا
chmod +x /home/almassar/backup.sh
crontab -e
# أضف: 0 2 * * * /home/almassar/backup.sh >> /home/almassar/backup.log 2>&1
```

### نقل النسخ لموقع خارجي
```bash
# رفع لـ Google Drive أو AWS S3
pip install rclone
rclone config  # إعداد الوجهة
# أضف في backup.sh:
# rclone copy "$BACKUP_DIR/db_$DATE.sql.gz" gdrive:almassar-backups/
```

---

## E) التعافي من الكوارث (Disaster Recovery)

### استعادة قاعدة البيانات من نسخة احتياطية
```bash
# 1. إيقاف التطبيق مؤقتًا
pm2 stop almassar

# 2. استعادة قاعدة البيانات
gunzip -c /path/to/db_YYYYMMDD_HHMMSS.sql.gz | psql -U almassar -h localhost almassar

# 3. إعادة تشغيل التطبيق
pm2 start almassar
```

### خطوات الطوارئ الكاملة (VPS معطوب)
```bash
# 1. إنشاء خادم VPS جديد
# 2. تثبيت المتطلبات (انظر قسم B)
# 3. استنساخ المستودع
git clone https://github.com/YOUR_USERNAME/almassar.git
# 4. نسخ ملف .env
# 5. بناء التطبيق
npm install --legacy-peer-deps && npx prisma generate && npm run build
# 6. استعادة قاعدة البيانات من النسخة الاحتياطية
# 7. تشغيل التطبيق
pm2 start npm --name "almassar" -- start
# الوقت المتوقع للاستعادة: 30-60 دقيقة
```

### مراقبة الصحة
```bash
# حالة التطبيق
pm2 status
pm2 logs almassar --lines 100

# حالة قاعدة البيانات
psql -U almassar -c "SELECT COUNT(*) FROM \"User\";"

# اختبار سريع
curl -f https://your-domain.dz/api/trpc/users.me || echo "⚠️ التطبيق لا يستجيب"
```
