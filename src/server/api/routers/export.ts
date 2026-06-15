/**
 * Export Router - تصدير PDF و Excel
 * للمفتش فقط
 */
import { z } from "zod";
import { router, inspectorProcedure } from "../trpc";

export const exportRouter = router({
  /**
   * جلب بيانات المستخدمين للتصدير
   */
  usersData: inspectorProcedure
    .input(
      z.object({ status: z.enum(["PENDING", "ACTIVE", "REJECTED", "DISABLED"]).optional() })
        .optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {};
      if (input?.status) where.status = input.status;
      return ctx.db.user.findMany({
        where,
        orderBy: { createdAt: "desc" },
        select: {
          id: true, name: true, email: true, school: true,
          employeeId: true, role: true, status: true, createdAt: true,
        },
      });
    }),

  /**
   * جلب بيانات الانشغالات للتصدير
   */
  ticketsData: inspectorProcedure
    .input(
      z.object({ status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]).optional() }).optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {};
      if (input?.status) where.status = input.status;
      return ctx.db.ticket.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          createdBy: { select: { name: true, school: true } },
          assignedTo: { select: { name: true } },
          responses: { select: { id: true } },
        },
      });
    }),

  /**
   * جلب بيانات الوثائق للتصدير
   */
  documentsData: inspectorProcedure
    .input(
      z.object({ status: z.enum(["DRAFT", "APPROVED"]).optional() }).optional()
    )
    .query(async ({ ctx, input }) => {
      const where: any = {};
      if (input?.status) where.status = input.status;
      return ctx.db.document.findMany({
        where,
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { name: true, school: true } },
        },
      });
    }),

  /**
   * جلب بيانات الدعوات للتصدير
   */
  invitationsData: inspectorProcedure.query(async ({ ctx }) => {
    return ctx.db.invitation.findMany({
      where: { createdById: ctx.user.id },
      orderBy: { createdAt: "desc" },
      include: {
        redemptions: { select: { userId: true, createdAt: true } },
      },
    });
  }),
});
