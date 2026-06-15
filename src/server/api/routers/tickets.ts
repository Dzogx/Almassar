import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, inspectorProcedure } from "../trpc";
import { audit, notify, notifyInspectors } from "@/server/helpers";

const ticketTypeEnum = z.enum(["LESSON_REQUEST", "EXAM_REQUEST", "PEDAGOGY_QUESTION", "ISSUE"]);

export const ticketsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3).max(300),
        type: ticketTypeEnum,
        content: z.string().min(10).max(5000),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const ticket = await ctx.db.ticket.create({
        data: { ...input, createdById: ctx.user.id, status: "OPEN" },
      });
      await notifyInspectors("انشغال جديد", `${input.title} - ${ctx.user.name}`, `/inspector/tickets/${ticket.id}`);
      return ticket;
    }),

  list: protectedProcedure
    .input(
      z.object({
        status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED"]).optional(),
        type: ticketTypeEnum.optional(),
        search: z.string().max(200).optional(),
        page: z.number().min(1).default(1),
        pageSize: z.number().min(1).max(50).default(15),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const page = input?.page ?? 1;
      const pageSize = input?.pageSize ?? 15;
      const skip = (page - 1) * pageSize;

      const where: any = {};
      if (ctx.user.role === "TEACHER") where.createdById = ctx.user.id;
      if (input?.status) where.status = input.status;
      if (input?.type) where.type = input.type;
      if (input?.search) {
        where.OR = [
          { title: { contains: input.search, mode: "insensitive" } },
          { content: { contains: input.search, mode: "insensitive" } },
        ];
      }

      const [tickets, total] = await Promise.all([
        ctx.db.ticket.findMany({
          where,
          include: {
            createdBy: { select: { id: true, name: true, school: true } },
            assignedTo: { select: { id: true, name: true } },
            responses: { include: { author: { select: { id: true, name: true, role: true } } }, orderBy: { createdAt: "asc" } },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: pageSize,
        }),
        ctx.db.ticket.count({ where }),
      ]);

      return { tickets, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const ticket = await ctx.db.ticket.findUnique({
        where: { id: input.id },
        include: {
          createdBy: { select: { id: true, name: true, school: true } },
          assignedTo: { select: { id: true, name: true } },
          responses: { include: { author: { select: { id: true, name: true, role: true } } }, orderBy: { createdAt: "asc" } },
        },
      });
      if (!ticket) throw new TRPCError({ code: "NOT_FOUND", message: "الانشغال غير موجود" });
      if (ctx.user.role === "TEACHER" && ticket.createdById !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية الوصول لهذا الانشغال" });
      }
      return ticket;
    }),

  assign: inspectorProcedure
    .input(z.object({ ticketId: z.string(), assignedToId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const ticket = await ctx.db.ticket.update({
        where: { id: input.ticketId },
        data: { assignedToId: input.assignedToId, status: "IN_PROGRESS" },
      });
      await audit(ctx.user.id, "TICKET_ASSIGNED", { ticketId: ticket.id });
      return ticket;
    }),

  reply: protectedProcedure
    .input(z.object({ ticketId: z.string(), content: z.string().min(1).max(3000) }))
    .mutation(async ({ ctx, input }) => {
      const ticket = await ctx.db.ticket.findUnique({ where: { id: input.ticketId } });
      if (!ticket) throw new TRPCError({ code: "NOT_FOUND", message: "الانشغال غير موجود" });
      if (ctx.user.role === "TEACHER" && ticket.createdById !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية الرد" });
      }

      await ctx.db.ticketResponse.create({
        data: { ticketId: input.ticketId, authorId: ctx.user.id, content: input.content },
      });

      if (ctx.user.role === "INSPECTOR") {
        await notify(ticket.createdById, "تم الرد على انشغالك", input.content.slice(0, 100), `/teacher/tickets/${ticket.id}`);
        if (ticket.status === "OPEN") {
          await ctx.db.ticket.update({ where: { id: ticket.id }, data: { status: "IN_PROGRESS" } });
        }
      } else {
        await notifyInspectors("رد جديد على انشغال", `${ctx.user.name}: ${input.content.slice(0, 100)}`, `/inspector/tickets/${ticket.id}`);
      }

      return { success: true };
    }),

  resolve: inspectorProcedure
    .input(z.object({ ticketId: z.string(), response: z.string().max(3000).optional() }))
    .mutation(async ({ ctx, input }) => {
      const ticket = await ctx.db.ticket.update({ where: { id: input.ticketId }, data: { status: "RESOLVED" } });
      if (input.response) {
        await ctx.db.ticketResponse.create({ data: { ticketId: ticket.id, authorId: ctx.user.id, content: input.response } });
      }
      await notify(ticket.createdById, "تم حل انشغالك", input.response ?? "تم الإغلاق من قبل المفتش.", `/teacher/tickets/${ticket.id}`);
      await audit(ctx.user.id, "TICKET_RESOLVED", { ticketId: ticket.id });
      return { success: true };
    }),
});
