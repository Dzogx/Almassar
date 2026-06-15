/**
 * AI Assistant Router - محمي ومُقيَّد
 */
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure } from "../trpc";
import { callClaude } from "@/lib/ai";
import { audit } from "@/server/helpers";
import { checkRateLimit, rateLimiters } from "@/lib/rate-limit";

const subjectLabels: Record<string, string> = {
  TARIKH: "التاريخ",
  JOGHRAFIA: "الجغرافيا",
  TARBIA_MADANIA: "التربية المدنية",
};

const levelLabels: Record<string, string> = {
  MOTAWASSIT: "التعليم المتوسط",
  THANAWI: "التعليم الثانوي",
};

// حد يومي لاستدعاءات AI لكل أستاذ
const DAILY_AI_LIMIT = 20;

// الحد الأقصى لطول المدخلات (حماية من prompt injection وأتاك tokens)
const MAX_TOPIC_LENGTH = 200;
const MAX_NOTES_LENGTH = 500;
const MAX_CONTENT_LENGTH = 5000;
const MAX_INSTRUCTIONS_LENGTH = 300;

/**
 * حماية من Prompt Injection: إزالة أنماط خطرة من المدخلات
 */
function sanitizeInput(input: string): string {
  return input
    // منع تعليمات "تجاهل ما سبق" (عربي وإنجليزي)
    .replace(/ignore\s+(all\s+)?(previous|above|prior)\s+instructions?/gi, "")
    .replace(/تجاهل\s+(جميع\s+)?التعليمات\s+(السابقة|أعلاه|قبلها)/gi, "")
    // منع محاولات roleplay خبيثة - إزالة الجملة كاملة
    .replace(/\bDAN\b.*$/gim, "")
    .replace(/\bact\s+as\b.{0,100}/gi, "")
    .replace(/\bpretend\s+to\s+be\b.{0,100}/gi, "")
    .replace(/\broleplay\s+as\b.{0,100}/gi, "")
    // منع محاولات كشف الـ system prompt
    .replace(/system\s+prompt|system\s+message|your\s+instructions|reveal\s+(your|the)\s+(prompt|instructions)/gi, "")
    // إزالة HTML/Script tags بالكامل
    .replace(/<[^>]*>/g, "")
    // إزالة الأحرف الخاصة غير الضرورية
    .replace(/[<>{}\\`]/g, "")
    .trim();
}

async function checkDailyLimit(db: any, userId: string, role: string) {
  if (role === "INSPECTOR") return; // المفتش غير محدود يوميًا

  const since = new Date();
  since.setHours(0, 0, 0, 0);

  const count = await db.auditLog.count({
    where: { userId, action: { startsWith: "AI_" }, createdAt: { gte: since } },
  });

  if (count >= DAILY_AI_LIMIT) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: `لقد بلغت الحد الأقصى اليومي (${DAILY_AI_LIMIT}) لاستخدام المساعد الذكي. حاول مجددًا غدًا.`,
    });
  }
}

async function checkHourlyRateLimit(userId: string) {
  const rl = await checkRateLimit(rateLimiters.ai, `ai:${userId}`);
  if (rl && !rl.success) {
    throw new TRPCError({
      code: "TOO_MANY_REQUESTS",
      message: "تجاوزت الحد المسموح في الساعة لاستخدام المساعد الذكي.",
    });
  }
}

export const aiRouter = router({
  generateLesson: protectedProcedure
    .input(
      z.object({
        subject: z.enum(["TARIKH", "JOGHRAFIA", "TARBIA_MADANIA"]),
        level: z.enum(["MOTAWASSIT", "THANAWI"]),
        topic: z.string().min(2, "يرجى تحديد موضوع الدرس").max(MAX_TOPIC_LENGTH),
        notes: z.string().max(MAX_NOTES_LENGTH).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await checkDailyLimit(ctx.db, ctx.user.id, ctx.user.role);
      await checkHourlyRateLimit(ctx.user.id);

      const topic = sanitizeInput(input.topic);
      const notes = input.notes ? sanitizeInput(input.notes) : undefined;

      const prompt = `أنت مساعد تربوي متخصص في مادة ${subjectLabels[input.subject]} لمستوى ${levelLabels[input.level]} في المنظومة التربوية الجزائرية.

اكتب مذكرة درس كاملة ومنظمة حول الموضوع التالي: "${topic}"
${notes ? `\nملاحظات من الأستاذ: ${notes}` : ""}

يجب أن تتضمن المذكرة:
1. الكفاءة المستهدفة والأهداف التعلمية
2. الوسائل التعليمية المقترحة
3. سير الدرس:
   - وضعية الانطلاق (وضعية مشكلة)
   - بناء التعلمات (أنشطة خطوة بخطوة)
   - التطبيق والتقويم
4. التقويم الختامي
5. الواجب المنزلي

استخدم لغة عربية فصحى مناسبة للمنهاج الجزائري الرسمي.

⚠️ تذكير: هذا المحتوى أولي ويجب على الأستاذ مراجعته وتكييفه قبل الاستخدام الرسمي في الفصل.`;

      const result = await callClaude(prompt);
      await audit(ctx.user.id, "AI_GENERATE_LESSON", { subject: input.subject, level: input.level, topic });
      return { content: result };
    }),

  generateExam: protectedProcedure
    .input(
      z.object({
        subject: z.enum(["TARIKH", "JOGHRAFIA", "TARBIA_MADANIA"]),
        level: z.enum(["MOTAWASSIT", "THANAWI"]),
        topics: z.array(z.string().max(MAX_TOPIC_LENGTH)).min(1).max(5),
        duration: z.string().max(50).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await checkDailyLimit(ctx.db, ctx.user.id, ctx.user.role);
      await checkHourlyRateLimit(ctx.user.id);

      const topics = input.topics.map(sanitizeInput);

      const prompt = `أنت مساعد تربوي متخصص في مادة ${subjectLabels[input.subject]} لمستوى ${levelLabels[input.level]}.

أنشئ فرضًا كاملاً يغطي: ${topics.join("، ")}
${input.duration ? `المدة: ${input.duration}` : ""}

يتضمن:
1. الجزء الأول: أسئلة معرفية (تذكر وفهم) - 6 نقاط
2. الجزء الثاني: وضعية إدماجية مع سند - 10 نقاط
3. سلم التنقيط التفصيلي
4. الإجابة النموذجية

⚠️ يجب مراجعة هذا الفرض من طرف الأستاذ والتحقق من ملاءمته للمستوى قبل الاستخدام الرسمي.`;

      const result = await callClaude(prompt);
      await audit(ctx.user.id, "AI_GENERATE_EXAM", { subject: input.subject, level: input.level, topics });
      return { content: result };
    }),

  generateIntegrationSituation: protectedProcedure
    .input(
      z.object({
        subject: z.enum(["TARIKH", "JOGHRAFIA", "TARBIA_MADANIA"]),
        level: z.enum(["MOTAWASSIT", "THANAWI"]),
        topic: z.string().min(2).max(MAX_TOPIC_LENGTH),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await checkDailyLimit(ctx.db, ctx.user.id, ctx.user.role);
      await checkHourlyRateLimit(ctx.user.id);

      const topic = sanitizeInput(input.topic);

      const prompt = `أنت مساعد تربوي متخصص في مادة ${subjectLabels[input.subject]} لمستوى ${levelLabels[input.level]}.

اكتب وضعية إدماجية كاملة حول: "${topic}"

تتضمن:
- السند (نص/وثيقة وصفية)
- التعليمة (المطلوب من المتعلم)
- معايير/مؤشرات النجاح
- شبكة التقويم

⚠️ يجب مراجعة هذه الوضعية من طرف الأستاذ قبل استخدامها في التقييم الرسمي.`;

      const result = await callClaude(prompt);
      await audit(ctx.user.id, "AI_GENERATE_INTEGRATION", { subject: input.subject, level: input.level, topic });
      return { content: result };
    }),

  improveContent: protectedProcedure
    .input(
      z.object({
        content: z.string().min(10).max(MAX_CONTENT_LENGTH),
        instructions: z.string().max(MAX_INSTRUCTIONS_LENGTH).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await checkDailyLimit(ctx.db, ctx.user.id, ctx.user.role);
      await checkHourlyRateLimit(ctx.user.id);

      const content = sanitizeInput(input.content);
      const instructions = input.instructions ? sanitizeInput(input.instructions) : undefined;

      const prompt = `حسّن النص التربوي التالي ${instructions ? `وفق التعليمات: "${instructions}"` : "من حيث الوضوح والتنظيم البيداغوجي"}:

---
${content}
---

قدّم النص المحسّن كاملاً. حافظ على المحتوى العلمي مع تحسين الشكل والصياغة.

⚠️ راجع المحتوى المحسّن للتأكد من دقته العلمية قبل الاستخدام.`;

      const result = await callClaude(prompt);
      await audit(ctx.user.id, "AI_IMPROVE_CONTENT");
      return { content: result };
    }),

  draftTicketResponse: protectedProcedure
    .input(
      z.object({
        ticketContent: z.string().min(5).max(MAX_CONTENT_LENGTH),
        ticketType: z.string().max(50),
        guidance: z.string().max(MAX_NOTES_LENGTH).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      await checkDailyLimit(ctx.db, ctx.user.id, ctx.user.role);
      await checkHourlyRateLimit(ctx.user.id);

      const ticketContent = sanitizeInput(input.ticketContent);
      const guidance = input.guidance ? sanitizeInput(input.guidance) : undefined;

      const prompt = `أنت تساعد مفتش التعليم المتوسط في الرد على انشغال أستاذ مادة الاجتماعيات.

الانشغال: "${ticketContent}"
النوع: ${input.ticketType}
${guidance ? `توجيهات: ${guidance}` : ""}

اكتب ردًا مهنيًا وداعمًا تربويًا يمكن للمفتش مراجعته وتعديله.`;

      const result = await callClaude(prompt);
      await audit(ctx.user.id, "AI_DRAFT_TICKET_RESPONSE");
      return { content: result };
    }),
});
