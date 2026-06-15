/**
 * Invitations Router - نظام الدعوات
 * المفتش فقط يمكنه إنشاء الدعوات وإدارتها
 * التسجيل مقيّد بوجود دعوة صالحة
 */
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, inspectorProcedure } from "../trpc";
import { audit } from "@/server/helpers";
import { generateInvitationCode, validateInvitation, buildInvitationUrl } from "@/lib/invitations";
import { sendInvitationEmail } from "@/lib/email";
import { checkRateLimit, rateLimiters } from "@/lib/rate-limit";

export const invitationsRouter = router({
  /**
   * إنشاء دعوة فردية
   */
  createIndividual: inspectorProcedure
    .input(
      z.object({
        email: z.string().email("البريد الإلكتروني غير صالح").optional(),
        expiresInDays: z.number().min(1).max(30).default(7),
        sendEmail: z.boolean().default(false),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Rate limiting على إنشاء الدعوات
      const rl = await checkRateLimit(rateLimiters.invitations, `inv:${ctx.user.id}`);
      if (rl && !rl.success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "تجاوزت الحد المسموح لإنشاء الدعوات في الساعة",
        });
      }

      const code = generateInvitationCode();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + input.expiresInDays);

      const invitation = await ctx.db.invitation.create({
        data: {
          code,
          kind: "INDIVIDUAL",
          email: input.email,
          maxUses: 1,
          expiresAt,
          createdById: ctx.user.id,
        },
      });

      await audit(ctx.user.id, "INVITATION_CREATED", {
        invitationId: invitation.id,
        kind: "INDIVIDUAL",
        email: input.email,
      });

      // إرسال الدعوة بالبريد إن طُلب
      if (input.sendEmail && input.email) {
        await sendInvitationEmail({
          email: input.email,
          code: invitation.code,
          inspectorName: ctx.user.name,
          expiresAt: invitation.expiresAt,
        });
        await audit(ctx.user.id, "INVITATION_EMAIL_SENT", { email: input.email });
      }

      return {
        invitation,
        url: buildInvitationUrl(invitation.code),
      };
    }),

  /**
   * إنشاء دعوات جماعية (Bulk)
   */
  createBulk: inspectorProcedure
    .input(
      z.object({
        count: z.number().min(1).max(50, "الحد الأقصى 50 دعوة في الدفعة الواحدة"),
        maxUsesEach: z.number().min(1).max(5).default(1),
        expiresInDays: z.number().min(1).max(30).default(7),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const rl = await checkRateLimit(rateLimiters.invitations, `inv:${ctx.user.id}`);
      if (rl && !rl.success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "تجاوزت الحد المسموح لإنشاء الدعوات في الساعة",
        });
      }

      const batchId = generateInvitationCode().slice(0, 16);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + input.expiresInDays);

      // إنشاء دفعة دعوات دفعة واحدة
      const data = Array.from({ length: input.count }).map(() => ({
        code: generateInvitationCode(),
        kind: "BULK" as const,
        maxUses: input.maxUsesEach,
        expiresAt,
        createdById: ctx.user.id,
        batchId,
      }));

      // Prisma لا يدعم createMany مع إعادة البيانات في كل قواعد البيانات
      // نستخدم loop مع transaction
      const invitations = await ctx.db.$transaction(
        data.map((d: any) => ctx.db.invitation.create({ data: d }))
      );

      await audit(ctx.user.id, "INVITATION_BULK_CREATED", {
        batchId,
        count: invitations.length,
      });

      return {
        batchId,
        invitations: invitations.map((inv: any) => ({
          ...inv,
          url: buildInvitationUrl(inv.code),
        })),
      };
    }),

  /**
   * قائمة الدعوات (مع فلترة حسب الحالة)
   */
  list: inspectorProcedure
    .input(
      z
        .object({
          status: z.enum(["ACTIVE", "EXPIRED", "REVOKED", "USED"]).optional(),
          page: z.number().min(1).default(1),
          pageSize: z.number().min(1).max(100).default(20),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const page = input?.page ?? 1;
      const pageSize = input?.pageSize ?? 20;
      const skip = (page - 1) * pageSize;

      // تحديث حالة الدعوات المنتهية تلقائيًا قبل الجلب
      await ctx.db.invitation.updateMany({
        where: { status: "ACTIVE", expiresAt: { lt: new Date() } },
        data: { status: "EXPIRED" },
      });

      const where: any = { createdById: ctx.user.id };
      if (input?.status) where.status = input.status;

      const [invitations, total] = await Promise.all([
        ctx.db.invitation.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: pageSize,
          include: {
            redemptions: {
              include: { invitation: false },
            },
          },
        }),
        ctx.db.invitation.count({ where }),
      ]);

      return {
        invitations: invitations.map((inv: any) => ({
          ...inv,
          url: buildInvitationUrl(inv.code),
        })),
        total,
        page,
        pageSize,
        totalPages: Math.ceil(total / pageSize),
      };
    }),

  /**
   * إلغاء (Revoke) دعوة
   */
  revoke: inspectorProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const inv = await ctx.db.invitation.findUnique({ where: { id: input.id } });
      if (!inv || inv.createdById !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "الدعوة غير موجودة" });
      }

      if (inv.status !== "ACTIVE") {
        throw new TRPCError({ code: "BAD_REQUEST", message: "لا يمكن إلغاء دعوة غير نشطة" });
      }

      await ctx.db.invitation.update({ where: { id: input.id }, data: { status: "REVOKED" } });
      await audit(ctx.user.id, "INVITATION_REVOKED", { invitationId: input.id });
      return { success: true };
    }),

  /**
   * تمديد صلاحية دعوة
   */
  extend: inspectorProcedure
    .input(z.object({ id: z.string(), additionalDays: z.number().min(1).max(30) }))
    .mutation(async ({ ctx, input }) => {
      const inv = await ctx.db.invitation.findUnique({ where: { id: input.id } });
      if (!inv || inv.createdById !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "الدعوة غير موجودة" });
      }

      const currentExpiry = inv.expiresAt > new Date() ? inv.expiresAt : new Date();
      const newExpiry = new Date(currentExpiry);
      newExpiry.setDate(newExpiry.getDate() + input.additionalDays);

      await ctx.db.invitation.update({
        where: { id: input.id },
        data: { expiresAt: newExpiry, status: "ACTIVE" },
      });

      await audit(ctx.user.id, "INVITATION_EXTENDED", {
        invitationId: input.id,
        additionalDays: input.additionalDays,
        newExpiry,
      });

      return { success: true, newExpiry };
    }),

  /**
   * حذف دعوة (مسموح فقط للدعوات غير المستخدمة)
   */
  delete: inspectorProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const inv = await ctx.db.invitation.findUnique({
        where: { id: input.id },
        include: { redemptions: true },
      });
      if (!inv || inv.createdById !== ctx.user.id) {
        throw new TRPCError({ code: "NOT_FOUND", message: "الدعوة غير موجودة" });
      }
      if (inv.redemptions.length > 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "لا يمكن حذف دعوة مستخدمة مسبقًا لحفظ السجلات",
        });
      }

      await ctx.db.invitation.delete({ where: { id: input.id } });
      await audit(ctx.user.id, "INVITATION_DELETED", { invitationId: input.id });
      return { success: true };
    }),

  /**
   * KPIs إحصاءات الدعوات للوحة المفتش
   */
  stats: inspectorProcedure.query(async ({ ctx }) => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const [active, used, expired, revoked, newRegistrations, totalUsers] = await Promise.all([
      ctx.db.invitation.count({ where: { status: "ACTIVE", expiresAt: { gte: now } } }),
      ctx.db.invitation.count({ where: { status: { in: ["USED"] } } }),
      ctx.db.invitation.count({ where: { OR: [{ status: "EXPIRED" }, { expiresAt: { lt: now } }] } }),
      ctx.db.invitation.count({ where: { status: "REVOKED" } }),
      ctx.db.user.count({ where: { role: "TEACHER", createdAt: { gte: monthStart } } }),
      ctx.db.user.count({ where: { role: "TEACHER", status: "ACTIVE" } }),
    ]);

    // نسبة تحويل الدعوات إلى حسابات نشطة
    const totalInvitations = await ctx.db.invitation.count();
    const conversionRate = totalInvitations > 0 ? Math.round((totalUsers / totalInvitations) * 100) : 0;

    return { active, used, expired, revoked, newRegistrations, conversionRate };
  }),

  /**
   * التحقق من صلاحية رمز دعوة (للاستخدام في صفحة التسجيل)
   */
  verify: inspectorProcedure
    .input(z.object({ code: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const inv = await ctx.db.invitation.findUnique({ where: { code: input.code } });
      if (!inv) return { valid: false, reason: "رمز الدعوة غير موجود" };
      const result = validateInvitation(inv);
      return result;
    }),
});
