import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { router, protectedProcedure, inspectorProcedure } from "../trpc";
import { audit, notify, notifyInspectors } from "@/server/helpers";

const subjectEnum = z.enum(["TARIKH", "JOGHRAFIA", "TARBIA_MADANIA"]);
const levelEnum = z.enum(["MOTAWASSIT", "THANAWI"]);
const docTypeEnum = z.enum(["LESSON", "EXAM", "RESOURCE"]);

export const documentsRouter = router({
  create: protectedProcedure
    .input(
      z.object({
        title: z.string().min(3).max(300),
        subject: subjectEnum,
        level: levelEnum,
        type: docTypeEnum,
        content: z.string().min(10).max(50000),
        fileUrl: z.string().url().optional(),
        fileName: z.string().max(255).optional(),
        fileSize: z.number().max(10 * 1024 * 1024).optional(), // 10MB max
        fileMime: z.string().max(100).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.document.create({
        data: { ...input, authorId: ctx.user.id, status: "DRAFT" },
      });
      await notifyInspectors(
        "وثيقة جديدة بانتظار الاعتماد",
        `${ctx.user.name} أضاف: ${doc.title}`,
        `/inspector/documents`
      );
      return doc;
    }),

  list: protectedProcedure
    .input(
      z.object({
        subject: subjectEnum.optional(),
        level: levelEnum.optional(),
        type: docTypeEnum.optional(),
        status: z.enum(["DRAFT", "APPROVED"]).optional(),
        mine: z.boolean().optional(),
        search: z.string().max(200).optional(),
        page: z.number().min(1).default(1),
        pageSize: z.number().min(1).max(50).default(12),
        sortBy: z.enum(["createdAt", "title"]).default("createdAt"),
        sortOrder: z.enum(["asc", "desc"]).default("desc"),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const page = input?.page ?? 1;
      const pageSize = input?.pageSize ?? 12;
      const skip = (page - 1) * pageSize;

      const where: any = {};
      if (input?.subject) where.subject = input.subject;
      if (input?.level) where.level = input.level;
      if (input?.type) where.type = input.type;
      if (input?.status) where.status = input.status;

      if (input?.search) {
        where.OR = [
          { title: { contains: input.search, mode: "insensitive" } },
          { content: { contains: input.search, mode: "insensitive" } },
        ];
      }

      if (ctx.user.role === "TEACHER") {
        if (input?.mine) {
          where.authorId = ctx.user.id;
        } else {
          where.OR = [
            ...(where.OR ?? []),
            { authorId: ctx.user.id },
            { status: "APPROVED" },
          ];
          if (!where.OR.length) delete where.OR;
          if (!input?.search) {
            delete where.OR;
            where.AND = [
              { OR: [{ authorId: ctx.user.id }, { status: "APPROVED" }] },
            ];
          }
        }
      }

      const orderBy: any = {};
      orderBy[input?.sortBy ?? "createdAt"] = input?.sortOrder ?? "desc";

      const [docs, total] = await Promise.all([
        ctx.db.document.findMany({
          where,
          include: { author: { select: { id: true, name: true, school: true } } },
          orderBy,
          skip,
          take: pageSize,
        }),
        ctx.db.document.count({ where }),
      ]);

      return { docs, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
    }),

  byId: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const doc = await ctx.db.document.findUnique({
        where: { id: input.id },
        include: { author: { select: { id: true, name: true, school: true } } },
      });
      if (!doc) throw new TRPCError({ code: "NOT_FOUND", message: "الوثيقة غير موجودة" });
      if (ctx.user.role === "TEACHER" && doc.status !== "APPROVED" && doc.authorId !== ctx.user.id) {
        throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية الوصول لهذه الوثيقة" });
      }
      return doc;
    }),

  update: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        title: z.string().min(3).max(300).optional(),
        content: z.string().min(10).max(50000).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.document.findUnique({ where: { id: input.id } });
      if (!doc) throw new TRPCError({ code: "NOT_FOUND", message: "الوثيقة غير موجودة" });

      const isOwner = doc.authorId === ctx.user.id;
      const isInspector = ctx.user.role === "INSPECTOR";

      if (!isOwner && !isInspector) throw new TRPCError({ code: "FORBIDDEN", message: "لا تملك صلاحية التعديل" });
      if (isOwner && !isInspector && doc.status === "APPROVED") {
        throw new TRPCError({ code: "FORBIDDEN", message: "لا يمكن تعديل وثيقة معتمدة" });
      }

      return ctx.db.document.update({ where: { id: input.id }, data: { title: input.title, content: input.content } });
    }),

  approve: inspectorProcedure
    .input(z.object({ docId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.document.update({ where: { id: input.docId }, data: { status: "APPROVED" } });
      await notify(doc.authorId, "تم اعتماد وثيقتك", doc.title, `/teacher/documents/${doc.id}`);
      await audit(ctx.user.id, "DOCUMENT_APPROVED", { docId: doc.id });
      return doc;
    }),

  delete: inspectorProcedure
    .input(z.object({ docId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const doc = await ctx.db.document.delete({ where: { id: input.docId } });
      await audit(ctx.user.id, "DOCUMENT_DELETED", { docId: doc.id, title: doc.title });
      return { success: true };
    }),
});
