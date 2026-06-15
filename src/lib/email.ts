/**
 * Email Service - Nodemailer
 * إرسال الدعوات والإشعارات عبر البريد الإلكتروني
 */
import nodemailer from "nodemailer";
import { buildInvitationUrl } from "./invitations";

function createTransport() {
  if (!process.env.SMTP_HOST) {
    console.warn("[Email] SMTP غير مُهيأ - إرسال البريد معطّل");
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT ?? "587"),
    secure: process.env.SMTP_PORT === "465",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

const transport = createTransport();

async function sendMail(options: {
  to: string;
  subject: string;
  html: string;
}) {
  if (!transport) {
    console.log("[Email] (Mock) إرسال إلى:", options.to, "| العنوان:", options.subject);
    return;
  }

  await transport.sendMail({
    from: process.env.SMTP_FROM ?? "منصة الاجتماعيات <noreply@almassar.dz>",
    ...options,
  });
}

/**
 * إرسال دعوة بالبريد الإلكتروني
 */
export async function sendInvitationEmail({
  email,
  code,
  inspectorName,
  expiresAt,
}: {
  email: string;
  code: string;
  inspectorName: string;
  expiresAt: Date;
}) {
  const url = buildInvitationUrl(code);
  const expiry = expiresAt.toLocaleDateString("ar-DZ", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  await sendMail({
    to: email,
    subject: "دعوة للانضمام إلى منصة الاجتماعيات الرقمية - المقاطعة الأولى ورقلة",
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #0f5132; color: white; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
          <h1 style="margin: 0; font-size: 20px;">منصة الاجتماعيات الرقمية</h1>
          <p style="margin: 5px 0 0; font-size: 13px; opacity: 0.9;">المقاطعة الأولى للتعليم المتوسط - ورقلة</p>
        </div>
        <div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;">
          <p>السلام عليكم ورحمة الله وبركاته،</p>
          <p>
            وجّه إليكم <strong>${inspectorName}</strong>، مفتش المقاطعة الأولى ورقلة، دعوةً رسمية
            للانضمام إلى منصة الاجتماعيات الرقمية الخاصة بأساتذة مادة الاجتماعيات.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${url}" style="background: #0f5132; color: white; padding: 14px 30px; border-radius: 8px; text-decoration: none; font-weight: bold; font-size: 16px;">
              إنشاء حساب جديد
            </a>
          </div>
          <p style="font-size: 13px; color: #64748b;">أو انسخ الرابط التالي في متصفحك:</p>
          <p style="word-break: break-all; font-size: 12px; background: #f8fafc; padding: 10px; border-radius: 6px; color: #334155;">${url}</p>
          <hr style="border-color: #e2e8f0; margin: 20px 0;">
          <p style="font-size: 13px; color: #94a3b8;">⚠️ هذه الدعوة صالحة حتى: <strong>${expiry}</strong></p>
          <p style="font-size: 13px; color: #94a3b8;">ملاحظة: حسابك سيخضع لمراجعة المفتش قبل التفعيل النهائي.</p>
        </div>
      </div>
    `,
  });
}

/**
 * إشعار بالبريد الإلكتروني عند تفعيل الحساب
 */
export async function sendAccountActivatedEmail({
  email,
  name,
}: {
  email: string;
  name: string;
}) {
  const loginUrl = `${process.env.NEXTAUTH_URL ?? ""}/login`;
  await sendMail({
    to: email,
    subject: "تم تفعيل حسابك - منصة الاجتماعيات الرقمية",
    html: `
      <div dir="rtl" style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: #0f5132; color: white; padding: 20px; border-radius: 10px 10px 0 0; text-align: center;">
          <h1 style="margin: 0; font-size: 20px;">منصة الاجتماعيات الرقمية</h1>
        </div>
        <div style="background: white; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 10px 10px;">
          <p>أستاذ(ة) ${name}،</p>
          <p>يسعدنا إعلامكم بأن حسابكم في منصة الاجتماعيات الرقمية <strong>قد تم تفعيله</strong> بنجاح من قبل المفتش.</p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${loginUrl}" style="background: #0f5132; color: white; padding: 14px 30px; border-radius: 8px; text-decoration: none; font-weight: bold;">
              تسجيل الدخول الآن
            </a>
          </div>
        </div>
      </div>
    `,
  });
}
