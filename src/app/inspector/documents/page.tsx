"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Trash2, FileText } from "lucide-react";
import { Card, PageHeader, Badge, Button, EmptyState, Pagination } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const statusFilters = [
  { value: "", label: "الكل" },
  { value: "DRAFT", label: "مسودات" },
  { value: "APPROVED", label: "معتمدة" },
];

export default function InspectorDocumentsPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const utils = trpc.useContext();

  const { data, isLoading } = trpc.documents.list.useQuery({
    status: status ? (status as any) : undefined,
    search: search || undefined,
    page,
    pageSize: 15,
  });

  const docs = data?.docs ?? [];

  const invalidate = () => utils.documents.list.invalidate();
  const approve = trpc.documents.approve.useMutation({ onSuccess: invalidate });
  const remove = trpc.documents.delete.useMutation({ onSuccess: invalidate });

  return (
    <div>
      <PageHeader title="إدارة الوثائق" subtitle="مراجعة واعتماد المذكرات والفروض والموارد التعليمية" />

      <div className="mb-4 flex flex-wrap gap-3">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="بحث في الوثائق..."
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-48" />
        {statusFilters.map(f => (
          <button key={f.value} onClick={() => { setStatus(f.value); setPage(1); }}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${status === f.value ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-300 text-slate-600"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? <p className="text-sm text-slate-500">جارٍ التحميل...</p>
        : !docs.length ? <EmptyState message="لا توجد وثائق." />
        : (
          <>
            <div className="space-y-3">
              {docs.map((doc: any) => (
                <Card key={doc.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <FileText size={18} className="mt-1 text-slate-400" />
                    <div>
                      <Link href={`/inspector/documents/${doc.id}`} className="font-semibold hover:underline">{doc.title}</Link>
                      <p className="mt-1 text-sm text-slate-500">{doc.author?.name} - {doc.author?.school}</p>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Badge value={doc.subject} /><Badge value={doc.level} /><Badge value={doc.type} /><Badge value={doc.status} />
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {doc.status === "DRAFT" && (
                      <Button onClick={() => approve.mutate({ docId: doc.id })} disabled={approve.isLoading}>
                        <span className="flex items-center gap-1.5"><Check size={14} /> اعتماد</span>
                      </Button>
                    )}
                    <Button variant="danger" onClick={() => { if (confirm("هل أنت متأكد من حذف هذه الوثيقة؟")) remove.mutate({ docId: doc.id }); }} disabled={remove.isLoading}>
                      <span className="flex items-center gap-1.5"><Trash2 size={14} /> حذف</span>
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
            <Pagination page={page} totalPages={data?.totalPages ?? 1} onPageChange={setPage} />
          </>
        )
      }
    </div>
  );
}
