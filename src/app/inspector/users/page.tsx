"use client";

import { useState } from "react";
import { Check, X, Ban, RotateCcw } from "lucide-react";
import { Card, PageHeader, Badge, Button, EmptyState, Pagination } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const filters = [
  { value: "PENDING", label: "بانتظار الموافقة" },
  { value: "ACTIVE", label: "نشطون" },
  { value: "REJECTED", label: "مرفوضون" },
  { value: "DISABLED", label: "معطّلون" },
];

export default function InspectorUsersPage() {
  const [status, setStatus] = useState<"PENDING" | "ACTIVE" | "REJECTED" | "DISABLED">("PENDING");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const utils = trpc.useContext();

  const { data, isLoading } = trpc.users.list.useQuery({ status, search: search || undefined, page, pageSize: 20 });
  const users = data?.users ?? [];

  const invalidate = () => utils.users.list.invalidate();
  const approve = trpc.users.approve.useMutation({ onSuccess: invalidate });
  const reject = trpc.users.reject.useMutation({ onSuccess: invalidate });
  const setStatusMutation = trpc.users.setStatus.useMutation({ onSuccess: invalidate });

  return (
    <div>
      <PageHeader title="إدارة المستخدمين" subtitle="مراجعة طلبات التسجيل وإدارة حسابات الأساتذة" />

      <div className="mb-4 flex flex-wrap gap-3">
        <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="بحث بالاسم أو البريد أو المؤسسة..."
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm w-64" />
        {filters.map(f => (
          <button key={f.value} onClick={() => { setStatus(f.value as any); setPage(1); }}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${status === f.value ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-300 text-slate-600"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {isLoading ? <p className="text-sm text-slate-500">جارٍ التحميل...</p>
        : !users.length ? <EmptyState message="لا يوجد مستخدمون في هذه الفئة." />
        : (
          <>
            <div className="space-y-3">
              {users.map((u: any) => (
                <Card key={u.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold">{u.name}</p>
                      <Badge value={u.status} /><Badge value={u.role} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">{u.email}</p>
                    <p className="text-sm text-slate-500">{u.school} - رقم وظيفي: {u.employeeId}</p>
                    <p className="mt-1 text-xs text-slate-400">تاريخ الطلب: {new Date(u.createdAt).toLocaleDateString("ar-DZ")}</p>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {u.status === "PENDING" && (<>
                      <Button onClick={() => approve.mutate({ userId: u.id })} disabled={approve.isLoading}><span className="flex items-center gap-1.5"><Check size={14} /> قبول</span></Button>
                      <Button variant="danger" onClick={() => reject.mutate({ userId: u.id })} disabled={reject.isLoading}><span className="flex items-center gap-1.5"><X size={14} /> رفض</span></Button>
                    </>)}
                    {u.status === "ACTIVE" && (
                      <Button variant="danger" onClick={() => setStatusMutation.mutate({ userId: u.id, status: "DISABLED" })} disabled={setStatusMutation.isLoading}><span className="flex items-center gap-1.5"><Ban size={14} /> تعطيل</span></Button>
                    )}
                    {(u.status === "DISABLED" || u.status === "REJECTED") && (
                      <Button onClick={() => setStatusMutation.mutate({ userId: u.id, status: "ACTIVE" })} disabled={setStatusMutation.isLoading}><span className="flex items-center gap-1.5"><RotateCcw size={14} /> إعادة تفعيل</span></Button>
                    )}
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
