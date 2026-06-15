"use client";

import { useState } from "react";
import { FileText, Table, Download, Users, Ticket, BookOpen, Mail } from "lucide-react";
import { Card, PageHeader, Button } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";
import { exportToPDF, exportToExcel } from "@/lib/export";

type ExportType = "users" | "tickets" | "documents" | "invitations";

const statusLabels: Record<string, string> = {
  PENDING: "قيد المراجعة", ACTIVE: "مفعّل", REJECTED: "مرفوض", DISABLED: "معطّل",
  OPEN: "مفتوح", IN_PROGRESS: "قيد المعالجة", RESOLVED: "محلول",
  DRAFT: "مسودة", APPROVED: "معتمدة",
  TARIKH: "تاريخ", JOGHRAFIA: "جغرافيا", TARBIA_MADANIA: "تربية مدنية",
  MOTAWASSIT: "متوسط", THANAWI: "ثانوي",
  LESSON: "مذكرة درس", EXAM: "فرض", RESOURCE: "مورد تعليمي",
  LESSON_REQUEST: "طلب مذكرة", EXAM_REQUEST: "طلب فرض",
  PEDAGOGY_QUESTION: "سؤال بيداغوجي", ISSUE: "مشكلة",
  INSPECTOR: "مفتش", TEACHER: "أستاذ",
};

function label(v: string) { return statusLabels[v] ?? v; }
function dateStr(d: any) { return d ? new Date(d).toLocaleDateString("ar-DZ") : ""; }

export default function ExportPage() {
  const [loading, setLoading] = useState<string | null>(null);

  const usersQ = trpc.export.usersData.useQuery(undefined, { enabled: false });
  const ticketsQ = trpc.export.ticketsData.useQuery(undefined, { enabled: false });
  const docsQ = trpc.export.documentsData.useQuery(undefined, { enabled: false });
  const invsQ = trpc.export.invitationsData.useQuery(undefined, { enabled: false });

  async function doExport(type: ExportType, format: "pdf" | "excel") {
    setLoading(`${type}-${format}`);
    try {
      let raw: any[] = [];
      if (type === "users") raw = (await usersQ.refetch()).data ?? [];
      if (type === "tickets") raw = (await ticketsQ.refetch()).data ?? [];
      if (type === "documents") raw = (await docsQ.refetch()).data ?? [];
      if (type === "invitations") raw = (await invsQ.refetch()).data ?? [];

      if (format === "excel") {
        const flat =
          type === "users"
            ? raw.map((r) => ({ الاسم: r.name, "البريد الإلكتروني": r.email, المؤسسة: r.school, "الرقم الوظيفي": r.employeeId, الدور: label(r.role), الحالة: label(r.status), "تاريخ التسجيل": dateStr(r.createdAt) }))
            : type === "tickets"
            ? raw.map((r) => ({ العنوان: r.title, النوع: label(r.type), الحالة: label(r.status), "صاحب الانشغال": r.createdBy?.name ?? "", المؤسسة: r.createdBy?.school ?? "", "عدد الردود": r.responses?.length ?? 0, "تاريخ الإنشاء": dateStr(r.createdAt) }))
            : type === "documents"
            ? raw.map((r) => ({ العنوان: r.title, المادة: label(r.subject), المستوى: label(r.level), النوع: label(r.type), الحالة: label(r.status), الأستاذ: r.author?.name ?? "", المؤسسة: r.author?.school ?? "", "تاريخ الإنشاء": dateStr(r.createdAt) }))
            : raw.map((r) => ({ الرمز: r.code?.slice(0, 20) + "...", النوع: label(r.kind), الحالة: label(r.status), البريد: r.email ?? "", "الاستخدامات": `${r.usedCount}/${r.maxUses}`, "تاريخ الانتهاء": dateStr(r.expiresAt), "تاريخ الإنشاء": dateStr(r.createdAt) }));

        const titles: Record<ExportType, string> = { users: "المستخدمون", tickets: "الانشغالات", documents: "الوثائق", invitations: "الدعوات" };
        await exportToExcel(flat, `تقرير_${titles[type]}_${dateStr(new Date()).replace(/\//g, "-")}`, titles[type]);
      } else {
        // PDF
        type ExportSpec = { headers: string[]; rows: (row: any) => (string | number)[] };
        const specs: Record<ExportType, ExportSpec> = {
          users: { headers: ["الاسم", "البريد الإلكتروني", "المؤسسة", "الرقم الوظيفي", "الدور", "الحالة", "التسجيل"], rows: (r) => [r.name, r.email, r.school, r.employeeId, label(r.role), label(r.status), dateStr(r.createdAt)] },
          tickets: { headers: ["العنوان", "النوع", "الحالة", "الأستاذ", "المؤسسة", "الردود", "التاريخ"], rows: (r) => [r.title, label(r.type), label(r.status), r.createdBy?.name ?? "", r.createdBy?.school ?? "", r.responses?.length ?? 0, dateStr(r.createdAt)] },
          documents: { headers: ["العنوان", "المادة", "المستوى", "النوع", "الحالة", "الأستاذ", "المؤسسة", "التاريخ"], rows: (r) => [r.title, label(r.subject), label(r.level), label(r.type), label(r.status), r.author?.name ?? "", r.author?.school ?? "", dateStr(r.createdAt)] },
          invitations: { headers: ["الرمز (مختصر)", "النوع", "الحالة", "البريد", "الاستخدامات", "الانتهاء", "الإنشاء"], rows: (r) => [r.code?.slice(0, 16) + "...", label(r.kind), label(r.status), r.email ?? "", `${r.usedCount}/${r.maxUses}`, dateStr(r.expiresAt), dateStr(r.createdAt)] },
        };
        const spec = specs[type];
        const titles: Record<ExportType, string> = { users: "تقرير المستخدمين", tickets: "تقرير الانشغالات", documents: "تقرير الوثائق", invitations: "تقرير الدعوات" };
        await exportToPDF({ title: titles[type], subtitle: "المقاطعة الأولى للتعليم المتوسط - ورقلة", headers: spec.headers, rows: raw.map(spec.rows), filename: `${titles[type]}_${dateStr(new Date()).replace(/\//g, "-")}` });
      }
    } catch (err: any) {
      alert("خطأ في التصدير: " + (err?.message ?? "حاول مجددًا"));
    } finally {
      setLoading(null);
    }
  }

  const sections = [
    { type: "users" as ExportType, label: "المستخدمون", icon: Users },
    { type: "tickets" as ExportType, label: "الانشغالات", icon: Ticket },
    { type: "documents" as ExportType, label: "الوثائق", icon: BookOpen },
    { type: "invitations" as ExportType, label: "الدعوات", icon: Mail },
  ];

  return (
    <div>
      <PageHeader title="تصدير التقارير" subtitle="تصدير بيانات المنصة بصيغة PDF أو Excel للتقارير الرسمية" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {sections.map(({ type, label: lbl, icon: Icon }) => (
          <Card key={type}>
            <div className="mb-3 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Icon size={20} />
              </div>
              <h3 className="font-bold">{lbl}</h3>
            </div>
            <div className="flex gap-3">
              <Button onClick={() => doExport(type, "pdf")} disabled={loading !== null}>
                <span className="flex items-center gap-1.5">
                  <FileText size={14} />
                  {loading === `${type}-pdf` ? "جارٍ التصدير..." : "PDF"}
                </span>
              </Button>
              <Button variant="secondary" onClick={() => doExport(type, "excel")} disabled={loading !== null}>
                <span className="flex items-center gap-1.5">
                  <Table size={14} />
                  {loading === `${type}-excel` ? "جارٍ التصدير..." : "Excel"}
                </span>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
