"use client";

import Link from "next/link";
import { FileText, Ticket, Sparkles, PlusCircle } from "lucide-react";
import { Card, PageHeader, Badge, EmptyState } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

export default function TeacherDashboard() {
  const { data: me } = trpc.users.me.useQuery();
  const { data: myDocsData } = trpc.documents.list.useQuery({ mine: true });
  const { data: myTicketsData } = trpc.tickets.list.useQuery({});

  const myDocs = myDocsData?.docs ?? [];
  const myTickets = myTicketsData?.tickets ?? [];

  const draftCount = myDocs.filter((d: any) => d.status === "DRAFT").length;
  const approvedCount = myDocs.filter((d: any) => d.status === "APPROVED").length;
  const openTickets = myTickets.filter((t: any) => t.status !== "RESOLVED").length;

  return (
    <div>
      <PageHeader
        title={`أهلاً، ${me?.name ?? ""}`}
        subtitle={`${me?.school ?? ""} - المقاطعة الأولى ورقلة`}
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card><p className="text-sm text-slate-500">وثائق معتمدة</p><p className="mt-1 text-2xl font-bold text-emerald-700">{approvedCount}</p></Card>
        <Card><p className="text-sm text-slate-500">مسودات</p><p className="mt-1 text-2xl font-bold text-amber-600">{draftCount}</p></Card>
        <Card><p className="text-sm text-slate-500">انشغالات قيد المعالجة</p><p className="mt-1 text-2xl font-bold text-sky-700">{openTickets}</p></Card>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { href: "/teacher/documents/new", icon: PlusCircle, label: "إضافة وثيقة جديدة", color: "emerald" },
          { href: "/teacher/ai-assistant", icon: Sparkles, label: "المساعد الذكي", color: "violet" },
          { href: "/teacher/tickets/new", icon: Ticket, label: "رفع انشغال للمفتش", color: "sky" },
        ].map(({ href, icon: Icon, label, color }) => (
          <Link key={href} href={href}>
            <Card className="flex items-center gap-3 transition hover:border-emerald-300 hover:shadow-md cursor-pointer">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-${color}-50 text-${color}-700`}>
                <Icon size={20} />
              </div>
              <p className="font-semibold">{label}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-bold">آخر وثائقي</h2>
          <Link href="/teacher/documents" className="text-sm text-emerald-700 hover:underline">عرض الكل</Link>
        </div>
        {!myDocs.length ? (
          <EmptyState message="لا توجد وثائق بعد. ابدأ بإضافة مذكرة درس أو فرض." />
        ) : (
          <div className="space-y-2">
            {myDocs.slice(0, 5).map((doc: any) => (
              <div key={doc.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-3">
                <div className="flex items-center gap-3">
                  <FileText size={18} className="text-slate-400" />
                  <div>
                    <p className="text-sm font-semibold">{doc.title}</p>
                    <div className="mt-1 flex gap-1.5"><Badge value={doc.subject} /><Badge value={doc.type} /></div>
                  </div>
                </div>
                <Badge value={doc.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
