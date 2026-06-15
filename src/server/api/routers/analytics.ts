import { z } from "zod";
import { router, inspectorProcedure } from "../trpc";

export const analyticsRouter = router({
  /**
   * نظرة عامة - KPIs الأساسية
   */
  overview: inspectorProcedure.query(async ({ ctx }) => {
    const [
      activeTeachers,
      pendingUsers,
      totalDocuments,
      approvedDocuments,
      openTickets,
      inProgressTickets,
      resolvedTickets,
    ] = await Promise.all([
      ctx.db.user.count({ where: { status: "ACTIVE", role: "TEACHER" } }),
      ctx.db.user.count({ where: { status: "PENDING" } }),
      ctx.db.document.count(),
      ctx.db.document.count({ where: { status: "APPROVED" } }),
      ctx.db.ticket.count({ where: { status: "OPEN" } }),
      ctx.db.ticket.count({ where: { status: "IN_PROGRESS" } }),
      ctx.db.ticket.count({ where: { status: "RESOLVED" } }),
    ]);

    return {
      activeTeachers,
      pendingUsers,
      totalDocuments,
      approvedDocuments,
      openTickets,
      inProgressTickets,
      resolvedTickets,
    };
  }),

  /**
   * توزيع الوثائق حسب المادة والنوع
   */
  documents: inspectorProcedure.query(async ({ ctx }) => {
    const bySubject = await ctx.db.document.groupBy({
      by: ["subject"],
      _count: { _all: true },
    });

    const byType = await ctx.db.document.groupBy({
      by: ["type"],
      _count: { _all: true },
    });

    const byStatus = await ctx.db.document.groupBy({
      by: ["status"],
      _count: { _all: true },
    });

    return {
      bySubject: bySubject.map((d: any) => ({ subject: d.subject, count: d._count._all })),
      byType: byType.map((d: any) => ({ type: d.type, count: d._count._all })),
      byStatus: byStatus.map((d: any) => ({ status: d.status, count: d._count._all })),
    };
  }),

  /**
   * إحصائيات الانشغالات
   */
  tickets: inspectorProcedure.query(async ({ ctx }) => {
    const byType = await ctx.db.ticket.groupBy({
      by: ["type"],
      _count: { _all: true },
    });

    const byStatus = await ctx.db.ticket.groupBy({
      by: ["status"],
      _count: { _all: true },
    });

    return {
      byType: byType.map((t: any) => ({ type: t.type, count: t._count._all })),
      byStatus: byStatus.map((t: any) => ({ status: t.status, count: t._count._all })),
    };
  }),

  /**
   * النشاط الزمني (آخر 30 يومًا) - عدد الوثائق والانشغالات المُنشأة يوميًا
   */
  activityTimeline: inspectorProcedure.query(async ({ ctx }) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const documents = await ctx.db.document.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    });

    const tickets = await ctx.db.ticket.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true },
    });

    const dayMap: Record<string, { date: string; documents: number; tickets: number }> = {};

    const toKey = (d: Date) => d.toISOString().slice(0, 10);

    for (let i = 29; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = toKey(d);
      dayMap[key] = { date: key, documents: 0 as number, tickets: 0 as number };
    }

    documents.forEach((doc: any) => {
      const key = toKey(doc.createdAt);
      if (dayMap[key]) dayMap[key].documents++;
    });

    tickets.forEach((t: any) => {
      const key = toKey(t.createdAt);
      if (dayMap[key]) dayMap[key].tickets++;
    });

    return Object.values(dayMap);
  }),

  /**
   * أكثر المواضيع/المواد طلبًا في الانشغالات (تحليل نصي مبسط حسب نوع الانشغال)
   */
  topRequestTypes: inspectorProcedure.query(async ({ ctx }) => {
    const result = await ctx.db.ticket.groupBy({
      by: ["type"],
      _count: { _all: true },
      orderBy: { _count: { id: "desc" } },
    });

    return result.map((r: any) => ({ type: r.type, count: r._count._all }));
  }),
});
