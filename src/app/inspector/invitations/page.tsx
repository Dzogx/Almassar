"use client";

import { useState } from "react";
import { Copy, Check, Plus, Ban, Trash2, Clock, Mail, Users, RefreshCw } from "lucide-react";
import { Card, PageHeader, Badge, Button, EmptyState, KpiCard } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const statusFilters = [
  { value: "", label: "الكل" },
  { value: "ACTIVE", label: "نشطة" },
  { value: "USED", label: "مستخدمة" },
  { value: "EXPIRED", label: "منتهية" },
  { value: "REVOKED", label: "ملغاة" },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs hover:bg-slate-50"
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
      {copied ? "تم" : "نسخ"}
    </button>
  );
}

export default function InspectorInvitationsPage() {
  const utils = trpc.useContext();
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  // Forms
  const [showIndividualForm, setShowIndividualForm] = useState(false);
  const [showBulkForm, setShowBulkForm] = useState(false);
  const [indEmail, setIndEmail] = useState("");
  const [indDays, setIndDays] = useState(7);
  const [indSendEmail, setIndSendEmail] = useState(false);
  const [bulkCount, setBulkCount] = useState(10);
  const [bulkDays, setBulkDays] = useState(7);
  const [bulkMaxUses, setBulkMaxUses] = useState(1);
  const [extendId, setExtendId] = useState<string | null>(null);
  const [extendDays, setExtendDays] = useState(7);

  const invalidate = () => {
    utils.invitations.list.invalidate();
    utils.invitations.stats.invalidate();
  };

  const { data: stats } = trpc.invitations.stats.useQuery();
  const { data: listData, isLoading } = trpc.invitations.list.useQuery({
    status: statusFilter as any || undefined,
    page,
    pageSize: 15,
  });

  const createInd = trpc.invitations.createIndividual.useMutation({ onSuccess: () => { invalidate(); setShowIndividualForm(false); setIndEmail(""); } });
  const createBulk = trpc.invitations.createBulk.useMutation({ onSuccess: () => { invalidate(); setShowBulkForm(false); } });
  const revoke = trpc.invitations.revoke.useMutation({ onSuccess: invalidate });
  const extend = trpc.invitations.extend.useMutation({ onSuccess: () => { invalidate(); setExtendId(null); } });
  const del = trpc.invitations.delete.useMutation({ onSuccess: invalidate });

  return (
    <div>
      <PageHeader title="إدارة الدعوات" subtitle="نظام دعوات مغلق - فقط المفتش يمكنه إنشاء دعوات للأساتذة" />

      {/* KPIs */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard title="دعوات نشطة" value={stats?.active} icon={<Users size={18} />} accent="primary" />
        <KpiCard title="مستخدمة" value={stats?.used} icon={<Check size={18} />} accent="gold" />
        <KpiCard title="منتهية" value={stats?.expired} icon={<Clock size={18} />} accent="blue" />
        <KpiCard title="تسجيلات هذا الشهر" value={stats?.newRegistrations} icon={<Plus size={18} />} accent="primary" />
        <KpiCard title="نسبة التحويل" value={`${stats?.conversionRate ?? 0}%`} icon={<RefreshCw size={18} />} accent="gold" />
      </div>

      {/* أزرار الإنشاء */}
      <div className="mb-4 flex flex-wrap gap-3">
        <Button onClick={() => { setShowIndividualForm(!showIndividualForm); setShowBulkForm(false); }}>
          <span className="flex items-center gap-2"><Plus size={16} /> دعوة فردية</span>
        </Button>
        <Button variant="secondary" onClick={() => { setShowBulkForm(!showBulkForm); setShowIndividualForm(false); }}>
          <span className="flex items-center gap-2"><Users size={16} /> دعوات جماعية</span>
        </Button>
      </div>

      {/* نموذج دعوة فردية */}
      {showIndividualForm && (
        <Card className="mb-4 max-w-lg">
          <h3 className="mb-3 font-bold">إنشاء دعوة فردية</h3>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">البريد الإلكتروني (اختياري)</label>
              <input type="email" value={indEmail} onChange={(e) => setIndEmail(e.target.value)}
                placeholder="للتحقق من هوية المستخدم عند التسجيل"
                className="w-full rounded-xl border border-slate-300 px-4 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">مدة الصلاحية (أيام)</label>
              <input type="number" min={1} max={30} value={indDays} onChange={(e) => setIndDays(+e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2 text-sm" />
            </div>
            {indEmail && (
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={indSendEmail} onChange={(e) => setIndSendEmail(e.target.checked)} />
                إرسال الدعوة عبر البريد الإلكتروني
              </label>
            )}
            {createInd.error && <p className="text-sm text-rose-600">{createInd.error.message}</p>}
            <div className="flex gap-2">
              <Button onClick={() => createInd.mutate({ email: indEmail || undefined, expiresInDays: indDays, sendEmail: indSendEmail })}
                disabled={createInd.isLoading}>
                {createInd.isLoading ? "جارٍ الإنشاء..." : "إنشاء الدعوة"}
              </Button>
              <Button variant="secondary" onClick={() => setShowIndividualForm(false)}>إلغاء</Button>
            </div>
          </div>
        </Card>
      )}

      {/* نموذج دعوات جماعية */}
      {showBulkForm && (
        <Card className="mb-4 max-w-lg">
          <h3 className="mb-3 font-bold">إنشاء دعوات جماعية</h3>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">العدد (1-50)</label>
                <input type="number" min={1} max={50} value={bulkCount} onChange={(e) => setBulkCount(+e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">الصلاحية (أيام)</label>
                <input type="number" min={1} max={30} value={bulkDays} onChange={(e) => setBulkDays(+e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">استخدامات/دعوة</label>
                <input type="number" min={1} max={5} value={bulkMaxUses} onChange={(e) => setBulkMaxUses(+e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm" />
              </div>
            </div>
            {createBulk.error && <p className="text-sm text-rose-600">{createBulk.error.message}</p>}
            <div className="flex gap-2">
              <Button onClick={() => createBulk.mutate({ count: bulkCount, expiresInDays: bulkDays, maxUsesEach: bulkMaxUses })}
                disabled={createBulk.isLoading}>
                {createBulk.isLoading ? "جارٍ الإنشاء..." : `إنشاء ${bulkCount} دعوة`}
              </Button>
              <Button variant="secondary" onClick={() => setShowBulkForm(false)}>إلغاء</Button>
            </div>
          </div>
        </Card>
      )}

      {/* عرض نتائج الدعوات الجماعية */}
      {createBulk.data && (
        <Card className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-bold text-emerald-700">تم إنشاء {createBulk.data.invitations.length} دعوة بنجاح!</h3>
            <CopyButton text={createBulk.data.invitations.map((i: any) => i.url).join("\n")} />
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {createBulk.data.invitations.map((inv: any) => (
              <div key={inv.id} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5 text-xs">
                <span className="font-mono text-slate-600">{inv.code.slice(0, 16)}...</span>
                <CopyButton text={inv.url} />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* فلاتر */}
      <div className="mb-4 flex flex-wrap gap-2">
        {statusFilters.map((f) => (
          <button key={f.value} onClick={() => { setStatusFilter(f.value); setPage(1); }}
            className={`rounded-xl border px-4 py-2 text-sm font-medium ${statusFilter === f.value ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-slate-300 text-slate-600"}`}>
            {f.label}
          </button>
        ))}
      </div>

      {/* قائمة الدعوات */}
      {isLoading ? <p className="text-sm text-slate-500">جارٍ التحميل...</p>
        : !listData?.invitations?.length ? <EmptyState message="لا توجد دعوات." />
        : (
          <div className="space-y-3">
            {listData.invitations.map((inv: any) => (
              <Card key={inv.id} className="space-y-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge value={inv.status} />
                      <Badge value={inv.kind} />
                      {inv.email && <span className="flex items-center gap-1 text-xs text-slate-500"><Mail size={11} /> {inv.email}</span>}
                    </div>
                    <p className="mt-1 font-mono text-xs text-slate-500">{inv.code.slice(0, 24)}...</p>
                    <p className="text-xs text-slate-400">
                      الاستخدامات: {inv.usedCount}/{inv.maxUses} |
                      تنتهي: {new Date(inv.expiresAt).toLocaleDateString("ar-DZ")}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <CopyButton text={inv.url} />
                    {inv.status === "ACTIVE" && (
                      <>
                        <Button variant="secondary" onClick={() => setExtendId(extendId === inv.id ? null : inv.id)}>
                          <span className="flex items-center gap-1"><Clock size={12} /> تمديد</span>
                        </Button>
                        <Button variant="danger" onClick={() => revoke.mutate({ id: inv.id })} disabled={revoke.isLoading}>
                          <span className="flex items-center gap-1"><Ban size={12} /> إلغاء</span>
                        </Button>
                      </>
                    )}
                    {inv.status !== "USED" && inv.redemptions.length === 0 && (
                      <Button variant="danger" onClick={() => del.mutate({ id: inv.id })} disabled={del.isLoading}>
                        <span className="flex items-center gap-1"><Trash2 size={12} /> حذف</span>
                      </Button>
                    )}
                  </div>
                </div>

                {/* نموذج التمديد */}
                {extendId === inv.id && (
                  <div className="flex items-center gap-2 border-t border-slate-100 pt-2">
                    <input type="number" min={1} max={30} value={extendDays}
                      onChange={(e) => setExtendDays(+e.target.value)}
                      className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-sm" />
                    <span className="text-sm text-slate-500">أيام إضافية</span>
                    <Button onClick={() => extend.mutate({ id: inv.id, additionalDays: extendDays })} disabled={extend.isLoading}>
                      {extend.isLoading ? "..." : "تمديد"}
                    </Button>
                    <Button variant="secondary" onClick={() => setExtendId(null)}>إلغاء</Button>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )
      }

      {/* Pagination */}
      {listData && listData.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button variant="secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>السابق</Button>
          <span className="text-sm text-slate-600">صفحة {page} من {listData.totalPages}</span>
          <Button variant="secondary" onClick={() => setPage(p => Math.min(listData.totalPages, p + 1))} disabled={page === listData.totalPages}>التالي</Button>
        </div>
      )}
    </div>
  );
}
