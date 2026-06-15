import { db } from "@/server/db";

/**
 * تسجيل عملية في سجل التدقيق (Audit Log)
 */
export async function audit(userId: string, action: string, meta?: Record<string, unknown>) {
  await db.auditLog.create({
    data: {
      userId,
      action,
      meta: meta ? JSON.stringify(meta) : null,
    },
  });
}

/**
 * إرسال إشعار لمستخدم معيّن
 */
export async function notify(
  userId: string,
  title: string,
  body: string,
  link?: string
) {
  await db.notification.create({
    data: { userId, title, body, link },
  });
}

/**
 * إرسال إشعار لجميع المفتشين
 */
export async function notifyInspectors(title: string, body: string, link?: string) {
  const inspectors = await db.user.findMany({
    where: { role: "INSPECTOR", status: "ACTIVE" },
    select: { id: true },
  });

  await db.notification.createMany({
    data: inspectors.map((i: any) => ({ userId: i.id, title, body, link })),
  });
}
