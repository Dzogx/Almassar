"use client";

import { useState } from "react";
import Link from "next/link";
import { PlusCircle, FileText } from "lucide-react";
import { Card, PageHeader, Badge, Button, EmptyState, Pagination } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const subjects = [
  { value: "", label: "كل المواد" },
  { value: "TARIKH", label: "تاريخ" },
  { value: "JOGHRAFIA", label: "جغرافيا" },
  { value: "TARBIA_MADANIA", label: "تربية مدنية" },
];
const types = [
  { value: "", label: "كل الأنواع" },
  { value: "LESSON", label: "مذكرة درس" },
  { value: "EXAM", label: "فرض/اختبار" },
  { value: "RESOURCE", label: "مورد تعليمي" },
];

export default function TeacherDocumentsPage() {
  const [subject, setSubject] = useState("");
  const [type, setType] = useState("");
  const [onlyMine, setOnlyMine] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = trpc.documents.list.useQuery({
    subject: subject ? (subject as any) : undefined,
    type: type ? (type as any) : undefined,
    mine: onlyMine,
    search: search || undefined,
    page,
    pageSize: 12,
  });

  const docs = data?.docs ?? [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <PageHeader title="الوثائق التربوية" subtitle="مذكرات، فروض، وموارد تعليمية" />
        <Link href="/teacher/documents/new"><Button><span className="flex items-center gap-2"><PlusCircle size={16} /> وثيقة جديدة</span></Button></Link>
      </div>

      <div className="mb-4 flex flex-wrap gap-3">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="بحث في الوثائق..."
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-48" />
        <select value={subject} onChange={(e) => { setSubject(e.target.value); setPage(1); }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
          {subjects.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
          {types.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <button onClick={() => { setOnlyMine(!onlyMine); setPage(1); }}
          className={`rounded-xl border px-3 py-2 text-sm font-medium ${onlyMine ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-300 text-slate-600"}`}>
          وثائقي فقط
        </button>
      </div>

      {isLoading ? <p className="text-sm text-slate-500">جارٍ التحميل...</p>
        : !docs.length ? <EmptyState message="لا توجد وثائق مطابقة." />
        : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {docs.map((doc: any) => (
                <Link key={doc.id} href={`/teacher/documents/${doc.id}`}>
                  <Card className="h-full transition hover:border-emerald-300 hover:shadow-md cursor-pointer">
                    <div className="mb-2 flex items-start justify-between">
                      <FileText size={18} className="text-slate-400" />
                      <Badge value={doc.status} />
                    </div>
                    <h3 className="font-semibold leading-snug">{doc.title}</h3>
                    <p className="mt-1 text-xs text-slate-500">{doc.author?.name} - {doc.author?.school}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge value={doc.subject} /><Badge value={doc.level} /><Badge value={doc.type} />
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
            <Pagination page={page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
          </>
        )
      }
    </div>
  );
}
