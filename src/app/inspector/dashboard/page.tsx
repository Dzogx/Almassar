"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { Users, FileText, Ticket, Clock, CheckCircle2 } from "lucide-react";
import { Card, KpiCard, PageHeader } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const subjectLabels: Record<string, string> = {
  TARIKH: "تاريخ",
  JOGHRAFIA: "جغرافيا",
  TARBIA_MADANIA: "تربية مدنية",
};

const ticketTypeLabels: Record<string, string> = {
  LESSON_REQUEST: "طلب مذكرة",
  EXAM_REQUEST: "طلب فرض",
  PEDAGOGY_QUESTION: "سؤال بيداغوجي",
  ISSUE: "مشكلة/إشكال",
};

const COLORS = ["#0f5132", "#c9a227", "#0ea5e9", "#e11d48"];

export default function InspectorDashboard() {
  const { data: overview } = trpc.analytics.overview.useQuery();
  const { data: docs } = trpc.analytics.documents.useQuery();
  const { data: tickets } = trpc.analytics.tickets.useQuery();
  const { data: timeline } = trpc.analytics.activityTimeline.useQuery();

  const docsBySubject = docs?.bySubject.map((d: any) => ({
    name: subjectLabels[d.subject] ?? d.subject,
    value: d.count,
  }));

  const ticketsByType = tickets?.byType.map((t: any) => ({
    name: ticketTypeLabels[t.type] ?? t.type,
    عدد: t.count,
  }));

  return (
    <div>
      <PageHeader title="لوحة تحكم المفتش" subtitle="نظرة شاملة على نشاط المقاطعة الأولى ورقلة" />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard title="الأساتذة النشطون" value={overview?.activeTeachers} icon={<Users size={20} />} accent="primary" />
        <KpiCard title="بانتظار الموافقة" value={overview?.pendingUsers} icon={<Clock size={20} />} accent="gold" />
        <KpiCard title="إجمالي الوثائق" value={overview?.totalDocuments} icon={<FileText size={20} />} accent="blue" />
        <KpiCard title="انشغالات مفتوحة" value={overview?.openTickets} icon={<Ticket size={20} />} accent="red" />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard title="وثائق معتمدة" value={overview?.approvedDocuments} icon={<CheckCircle2 size={20} />} accent="primary" />
        <KpiCard title="انشغالات قيد المعالجة" value={overview?.inProgressTickets} icon={<Clock size={20} />} accent="gold" />
        <KpiCard title="انشغالات محلولة" value={overview?.resolvedTickets} icon={<CheckCircle2 size={20} />} accent="primary" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-4 font-bold">النشاط الزمني (آخر 30 يومًا)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={timeline}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} tickFormatter={(d) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10 }} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="documents" name="وثائق" stroke="#0f5132" strokeWidth={2} />
              <Line type="monotone" dataKey="tickets" name="انشغالات" stroke="#c9a227" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <h3 className="mb-4 font-bold">الوثائق حسب المادة</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={docsBySubject}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={90}
                label
              >
                {docsBySubject?.map((_: any, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card className="lg:col-span-2">
          <h3 className="mb-4 font-bold">الانشغالات حسب النوع</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={ticketsByType}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="عدد" fill="#0f5132" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}
