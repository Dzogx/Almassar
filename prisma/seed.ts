/**
 * Seed Script - إنشاء حساب المفتش الأولي
 * يُشغَّل مرة واحدة على قاعدة بيانات فارغة
 */
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const db = new PrismaClient();

async function main() {
  console.log("🌱 بدء تهيئة قاعدة البيانات...");

  const inspectorEmail = process.env.SEED_INSPECTOR_EMAIL ?? "inspector@education.dz";
  const inspectorPassword = process.env.SEED_INSPECTOR_PASSWORD ?? "ChangeMe123!";

  // التحقق من عدم وجود مفتش مسبقًا
  const existing = await db.user.findUnique({ where: { email: inspectorEmail } });
  if (existing) {
    console.log(`⚠️  حساب المفتش موجود مسبقًا: ${inspectorEmail}`);
    return;
  }

  const hashedPassword = await hash(inspectorPassword, 12);

  const inspector = await db.user.create({
    data: {
      name: "مفتش المقاطعة الأولى ورقلة",
      email: inspectorEmail,
      password: hashedPassword,
      role: "INSPECTOR",
      district: "المقاطعة الأولى ورقلة",
      school: "مقر مفتشية المقاطعة الأولى",
      employeeId: "INSP-0001",
      status: "ACTIVE",
      sessionVersion: 0,
    },
  });

  console.log("✅ تم إنشاء حساب المفتش بنجاح:");
  console.log(`   البريد الإلكتروني: ${inspectorEmail}`);
  console.log(`   كلمة المرور الأولية: ${inspectorPassword}`);
  console.log("");
  console.log("⚠️  مهم: قم بتغيير كلمة المرور فورًا بعد أول تسجيل دخول!");
  console.log(`   المعرف: ${inspector.id}`);
}

main()
  .catch((e) => {
    console.error("❌ خطأ في التهيئة:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
