import { z } from "zod";
import { router, protectedProcedure } from "../trpc";

export const notificationsRouter = router({
  list: protectedProcedure.query(({ ctx }) => {
    return ctx.db.notification.findMany({
      where: { userId: ctx.user.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
  }),

  unreadCount: protectedProcedure.query(({ ctx }) => {
    return ctx.db.notification.count({
      where: { userId: ctx.user.id, read: false },
    });
  }),

  markAsRead: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(({ ctx, input }) => {
      return ctx.db.notification.update({
        where: { id: input.id },
        data: { read: true },
      });
    }),

  markAllAsRead: protectedProcedure.mutation(({ ctx }) => {
    return ctx.db.notification.updateMany({
      where: { userId: ctx.user.id, read: false },
      data: { read: true },
    });
  }),
});
