/**
 * Users Router - التسجيل مقيّد بالدعوة (Invitation Only)
 */
import { z } from "zod";
import { hash } from "bcryptjs";
import { TRPCError } from "@trpc/server";
import { router, publicProcedure, protectedProcedure, inspectorProcedure } from "../trpc";
import { audit, notify, notifyInspectors } from "@/server/helpers";
import { validateInvitation } from "@/lib/invitations";
import { checkRateLimit, rateLimiters } from "@/lib/rate-limit";
import { sendAccountActivatedEmail } from "@/lib/email";

export const usersRouter = router({
  /**
   * تسجيل أستاذ جديد
   * يتطلب: رمز دعوة صالح → ينشئ حساب بحالة PENDING → ينتظر موافقة المفتش
   */
  register: publicProcedure
    .input(
      z.object({
        name: z.string().min(3, "الاسم يجب أن يحتوي 3 أحرف على الأقل").max(100),
        email: z.string().email("البريد الإلكتروني غير صالح"),
        password: z
          .string()
          .min(8, "كلمة المرور يجب أن تكون 8 أحرف على الأقل")
          .max(128)
          .regex(/[A-Z]/, "يجب أن تحتوي على حرف كبير واحد على الأقل")
          .regex(/[0-9]/, "يجب أن تحتوي على رقم واحد على الأقل"),
        school: z.string().min(2, "اسم المؤسسة مطلوب").max(200),
        employeeId: z.string().min(2, "الرقم الوظيفي مطلوب").max(50),
        invitationCode: z.string().min(1, "رمز الدعوة مطلوب"),
        clientIp: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Rate limiting على التسجيل
      const ip = input.clientIp ?? "unknown";
      const rl = await checkRateLimit(rateLimiters.register, `register:${ip}`);
      if (rl && !rl.success) {
        throw new TRPCError({
          code: "TOO_MANY_REQUESTS",
          message: "تجاوزت الحد المسموح لطلبات التسجيل. حاول مجددًا بعد 5 دقائق.",
        });
      }

      // 1. التحقق من رمز الدعوة
      const invitation = await ctx.db.invitation.findUnique({
        where: { code: input.invitationCode },
      });

      if (!invitation) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "رمز الدعوة غير صالح. يرجى التواصل مع مفتش المقاطعة للحصول على دعوة.",
        });
      }

      const validationResult = validateInvitation(invitation);
      if (!validationResult.valid) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: validationResult.reason ?? "الدعوة غير صالحة",
        });
      }

      // للدعوات الفردية: التحقق من أن البريد يطابق المُحدَّد في الدعوة
      if (invitation.kind === "INDIVIDUAL" && invitation.email && invitation.email !== input.email) {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "هذه الدعوة مخصصة لبريد إلكتروني مختلف",
        });
      }

      // 2. التحقق من عدم تكرار البريد/الرقم الوظيفي
      const [existingEmail, existingEmployeeId] = await Promise.all([
        ctx.db.user.findUnique({ where: { email: input.email } }),
        ctx.db.user.findUnique({ where: { employeeId: input.employeeId } }),
      ]);

      if (existingEmail) {
        throw new TRPCError({ code: "CONFLICT", message: "هذا البريد الإلكتروني مسجّل مسبقًا" });
      }
      if (existingEmployeeId) {
        throw new TRPCError({ code: "CONFLICT", message: "هذا الرقم الوظيفي مسجّل مسبقًا" });
      }

      // 3. إنشاء المستخدم وتحديث الدعوة في transaction واحدة
      const hashedPassword = await hash(input.password, 12);

      const user = await ctx.db.$transaction(async (tx: any) => {
        const newUser = await tx.user.create({
          data: {
            name: input.name,
            email: input.email,
            password: hashedPassword,
            school: input.school,
            employeeId: input.employeeId,
            role: "TEACHER",
            status: "PENDING",
            district: "المقاطعة الأولى ورقلة",
            invitationUsedId: invitation.id,
          },
        });

        // تحديث عداد الاستخدام
        const updatedInv = await tx.invitation.update({
          where: { id: invitation.id },
          data: {
            usedCount: { increment: 1 },
            // تحديث حالة الدعوة إذا استنفدت كل استخداماتها
            status:
              invitation.usedCount + 1 >= invitation.maxUses ? "USED" : undefined,
            // ربط المستخدم بالدعوة الفردية
            ...(invitation.kind === "INDIVIDUAL" ? { usedByUserId: newUser.id } : {}),
          },
        });

        // تسجيل استخدام الدعوة
        await tx.invitationRedemption.create({
          data: { invitationId: invitation.id, userId: newUser.id },
        });

        return newUser;
      });

      // إشعار المفتشين بطلب التسجيل الجديد
      await notifyInspectors(
        "طلب تسجيل جديد",
        `${user.name} (${user.school}) طلب الانضمام إلى المنصة.`,
        "/inspector/users"
      );

      await audit(user.id, "USER_REGISTERED", {
        invitationId: invitation.id,
        school: user.school,
      });

      return { id: user.id, status: user.status };
    }),

  /**
   * قائمة المستخدمين مع بحث وترقيم - للمفتش فقط
   */
  list: inspectorProcedure
    .input(
      z
        .object({
          status: z.enum(["PENDING", "ACTIVE", "REJECTED", "DISABLED"]).optional(),
          search: z.string().optional(),
          page: z.number().min(1).default(1),
          pageSize: z.number().min(1).max(100).default(20),
        })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const page = input?.page ?? 1;
      const pageSize = input?.pageSize ?? 20;
      const skip = (page - 1) * pageSize;

      const where: any = {};
      if (input?.status) where.status = input.status;
      if (input?.search) {
        where.OR = [
          { name: { contains: input.search, mode: "insensitive" } },
          { email: { contains: input.search, mode: "insensitive" } },
          { school: { contains: input.search, mode: "insensitive" } },
          { employeeId: { contains: input.search } },
        ];
      }

      const [users, total] = await Promise.all([
        ctx.db.user.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: pageSize,
          select: {
            id: true,
            name: true,
            email: true,
            school: true,
            employeeId: true,
            role: true,
            status: true,
            createdAt: true,
          },
        }),
        ctx.db.user.count({ where }),
      ]);

      return { users, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
    }),

  /**
   * الموافقة على مستخدم - للمفتش فقط
   */
  approve: inspectorProcedure
    .input(z.object({ userId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.update({
        where: { id: input.userId },
        data: { status: "ACTIVE" },
      });

      await notify(
        user.id,
        "تم تفعيل حسابك",
        "تمت الموافقة على حسابك من قبل المفتش. يمكنك الآن تسجيل الدخول."
      );

      // إرسال بريد إلكتروني للإشعار
      await sendAccountActivatedEmail({ email: user.email, name: user.name }).catch(
        () => {} // عدم إيقاف العملية إذا فشل البريد
      );

      await audit(ctx.user.id, "USER_APPROVED", { targetUserId: user.id });
      return { success: true };
    }),

  /**
   * رفض مستخدم - للمفتش فقط
   */
  reject: inspectorProcedure
    .input(z.object({ userId: z.string(), reason: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.update({
        where: { id: input.userId },
        // رفع sessionVersion لإبطال أي جلسة إذا كان مسجلاً بطريقة ما
        data: { status: "REJECTED", sessionVersion: { increment: 1 } },
      });
      await audit(ctx.user.id, "USER_REJECTED", { targetUserId: user.id, reason: input.reason });
      return { success: true };
    }),

  /**
   * تعطيل / إعادة تفعيل مستخدم - للمفتش فقط
   * تعطيل المستخدم يرفع sessionVersion → يُبطل جلساته الحالية فورًا
   */
  setStatus: inspectorProcedure
    .input(
      z.object({
        userId: z.string(),
        status: z.enum(["ACTIVE", "DISABLED"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.update({
        where: { id: input.userId },
        data: {
          status: input.status,
          // رفع sessionVersion عند التعطيل → يُبطل جميع جلساته الحالية
          sessionVersion: input.status === "DISABLED" ? { increment: 1 } : undefined,
        },
      });

      if (input.status === "ACTIVE") {
        await notify(user.id, "تم إعادة تفعيل حسابك", "يمكنك الآن تسجيل الدخول مجددًا.");
      }

      await audit(ctx.user.id, "USER_STATUS_CHANGED", {
        targetUserId: user.id,
        newStatus: input.status,
      });
      return { success: true };
    }),

  /**
   * بيانات المستخدم الحالي
   */
  me: protectedProcedure.query(({ ctx }) => {
    return ctx.db.user.findUnique({
      where: { id: ctx.user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        school: true,
        employeeId: true,
        district: true,
        status: true,
        createdAt: true,
      },
    });
  }),

  /**
   * قائمة الأساتذة النشطين (للمفتش)
   */
  activeTeachers: inspectorProcedure.query(({ ctx }) => {
    return ctx.db.user.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, school: true, role: true },
      orderBy: { name: "asc" },
      take: 500, // upper bound for a single district (never exceeds 200 in practice)
    });
  }),
});
