/**
 * Invitation System - Core Logic
 * نظام الدعوات: توليد رموز آمنة، التحقق منها، تسجيل الاستخدام
 */
import { randomBytes } from "crypto";

/**
 * توليد رمز دعوة cryptographically secure
 * 32 بايت عشوائية → 64 حرف hex → غير قابل للتخمين
 */
export function generateInvitationCode(): string {
  return randomBytes(32).toString("hex");
}

/**
 * توليد رمز دعوة صديق للقراءة (مختصر للعرض في UI)
 * 6 أحرف UPPERCASE - للعرض فقط، ليس للأمان
 */
export function generateShortCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // بدون أحرف مربكة (0,O,I,1)
  return Array.from(randomBytes(6))
    .map((b) => chars[b % chars.length])
    .join("");
}

/**
 * بناء رابط الدعوة الكامل
 */
export function buildInvitationUrl(code: string): string {
  const base = process.env.NEXTAUTH_URL ?? "http://localhost:3000";
  return `${base}/register?invite=${code}`;
}

/**
 * التحقق من صلاحية دعوة
 */
export function validateInvitation(invitation: {
  status: string;
  expiresAt: Date;
  usedCount: number;
  maxUses: number;
}): { valid: boolean; reason?: string } {
  if (invitation.status === "REVOKED") {
    return { valid: false, reason: "هذه الدعوة ملغاة" };
  }

  if (invitation.status === "EXPIRED" || invitation.expiresAt < new Date()) {
    return { valid: false, reason: "انتهت صلاحية هذه الدعوة" };
  }

  if (invitation.usedCount >= invitation.maxUses) {
    return { valid: false, reason: "تم استنفاد عدد الاستخدامات المسموح لهذه الدعوة" };
  }

  return { valid: true };
}
