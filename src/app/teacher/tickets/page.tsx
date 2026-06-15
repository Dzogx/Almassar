"use client";

import { useState } from "react";
import Link from "next/link";
import { PlusCircle, MessageSquare } from "lucide-react";
import { Card, PageHeader, Badge, Button, EmptyState, Pagination } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

export default function TeacherTicketsPage() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading } = trpc.tickets.list.useQuery({ search: search || undefined, page, pageSize: 15 });
  const tickets = data?.tickets ?? [];

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <PageHeader title="انشغالاتي" subtitle="جميع التواصل المهني مع المفتش يتم عبر نظام الانشغالات" />
        <Link href="/teacher/tickets/new"><Button><span className="flex items-center gap-2"><PlusCircle size={16} /> انشغال جديد</span></Button></Link>
      </div>

      <div className="mb-4">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="بحث في الانشغالات..."
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-64" />
      </div>

      {isLoading ? <p className="text-sm text-slate-500">جارٍ التحميل...</p>
        : !tickets.length ? <EmptyState message="لا توجد انشغالات مرفوعة بعد." />
        : (
          <>
            <div className="space-y-3">
              {tickets.map((ticket: any) => (
                <Link key={ticket.id} href={`/teacher/tickets/${ticket.id}`}>
                  <Card className="transition hover:border-emerald-300 hover:shadow-md cursor-pointer">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold">{ticket.title}</h3>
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
