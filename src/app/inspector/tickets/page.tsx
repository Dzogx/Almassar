"use client";

import { useState } from "react";
import Link from "next/link";
import { MessageSquare } from "lucide-react";
import { Card, PageHeader, Badge, EmptyState, Pagination } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const statusFilters = [
  { value: "", label: "الكل" },
  { value: "OPEN", label: "مفتوح" },
  { value: "IN_PROGRESS", label: "قيد المعالجة" },
  { value: "RESOLVED", label: "محلول" },
];

export default function InspectorTicketsPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = trpc.tickets.list.useQuery({
    status: status ? (status as any) : undefined,
    search: search || undefined,
    page,
    pageSize: 15,
  });

  const tickets = data?.tickets ?? [];

  return (
    <div>
      <PageHeader title="الانشغالات" subtitle="جميع انشغالات الأساتذة - النظام الرسمي الوحيد للتواصل" />

      <div className="mb-4 flex flex-wrap gap-3">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="بحث في الانشغالات..."
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-48" />
        {statusFilters.map(f => (
          <button key={f.value} onClick={() => { setStatus(f.value); setPage(1); }}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${status === f.value ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-300 text-slate-600"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? <p className="text-sm text-slate-500">جارٍ التحميل...</p>
        : !tickets.length ? <EmptyState message="لا توجد انشغالات." />
        : (
          <>
            <div className="space-y-3">
              {tickets.map((ticket: any) => (
                <Link key={ticket.id} href={`/inspector/tickets/${ticket.id}`}>
                  <Card className="transition hover:border-emerald-300 hover:shadow-md cursor-pointer">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{ticket.title}</h3>
                        <p className="mt-1 text-sm text-slate-500">{ticket.createdBy?.name} - {ticket.createdBy?.school}</p>
                        <p className="mt-1 line-clamp-1 text-sm text-slate-500">{ticket.content}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <Badge value={ticket.status} /><Badge value={ticket.type} />
                      </div>
                    </div>
                    {ticket.responses?.length > 0 && (
                      <p className="mt-2 flex items-center gap-1 text-xs text-emerald-700">
                        <MessageSquare size={12} /> {ticket.responses.length} رد(ود)
                      </p>
                    )}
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
