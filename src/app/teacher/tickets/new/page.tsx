"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, PageHeader, Button } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const types = [
  { value: "LESSON_REQUEST", label: "طلب مذكرة" },
  { value: "EXAM_REQUEST", label: "طلب فرض" },
  { value: "PEDAGOGY_QUESTION", label: "سؤال بيداغوجي" },
  { value: "ISSUE", label: "مشكلة/إشكال" },
];

export default function NewTicketPage() {
  const router = useRouter();
  const utils = trpc.useContext();

  const [form, setForm] = useState({ title: "", type: "PEDAGOGY_QUESTION", content: "" });

  const create = trpc.tickets.create.useMutation({
    onSuccess: () => {
      utils.tickets.list.invalidate();
      router.push("/teacher/tickets");
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate(form as any);
  }

  return (
    <div>
      <PageHeader title="رفع انشغال جديد" subtitle="سيتم إشعار المفتش فورًا بهذا الانشغال" />

      <Card className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">نوع الانشغال</label>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
            >
              {types.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">العنوان</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="مثال: استفسار حول توقيت تسليم الفروض"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">التفاصيل</label>
            <textarea
              required
              rows={6}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              placeholder="اشرح طلبك أو سؤالك بالتفصيل..."
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
            />
          </div>

          {create.error && (
            <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {create.error.message}
            </div>
          )}

          <div className="flex gap-3">
            <Button type="submit" disabled={create.isLoading}>
              {create.isLoading ? "جارٍ الإرسال..." : "إرسال الانشغال"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>
              إلغاء
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
