import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import type { createTRPCContext } from "./trpc-context";

type Context = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError:
          error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

/**
 * يضمن أن المستخدم مسجّل الدخول وحسابه مفعّل (status === ACTIVE)
 * لا يمكن لأي مستخدم غير مفعّل تنفيذ أي عملية محمية
 */
const enforceUserIsActive = t.middleware(({ ctx, next }) => {
  if (!ctx.session?.user) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "يجب تسجيل الدخول" });
  }

  const user = ctx.session.user as any;

  if (user.status !== "ACTIVE") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "حسابك غير مفعّل، يرجى انتظار موافقة المفتش",
    });
  }

  return next({
    ctx: {
      ...ctx,
      user,
    },
  });
});

/**
 * عمليات محصورة بالمفتش فقط (إدارة المستخدمين، اعتماد الوثائق، التحليلات...)
 */
const enforceUserIsInspector = t.middleware(({ ctx, next }) => {
  const user = ctx.session?.user as any;

  if (!user || user.status !== "ACTIVE") {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "يجب تسجيل الدخول" });
  }

  if (user.role !== "INSPECTOR") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "هذه العملية محصورة بالمفتش فقط",
    });
  }

  return next({ ctx: { ...ctx, user } });
});

/** أي مستخدم نشط (أستاذ أو مفتش) */
export const protectedProcedure = t.procedure.use(enforceUserIsActive);

/** المفتش فقط */
export const inspectorProcedure = t.procedure.use(enforceUserIsInspector);
