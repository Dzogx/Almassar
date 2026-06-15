"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, PageHeader, Button } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const subjects = [
  { value: "TARIKH", label: "تاريخ" },
  { value: "JOGHRAFIA", label: "جغرافيا" },
  { value: "TARBIA_MADANIA", label: "تربية مدنية" },
];

const levels = [
  { value: "MOTAWASSIT", label: "متوسط" },
  { value: "THANAWI", label: "ثانوي" },
];

const types = [
  { value: "LESSON", label: "مذكرة درس" },
  { value: "EXAM", label: "فرض/اختبار" },
  { value: "RESOURCE", label: "مورد تعليمي" },
];

export default function NewDocumentPage() {
  const router = useRouter();
  const utils = trpc.useContext();

  const [form, setForm] = useState({
    title: "",
    subject: "TARIKH",
    level: "MOTAWASSIT",
    type: "LESSON",
    content: "",
  });

  const create = trpc.documents.create.useMutation({
    onSuccess: (doc) => {
      utils.documents.list.invalidate();
      router.push(`/teacher/documents/${doc.id}`);
    },
  });

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    create.mutate(form as any);
  }

  return (
    <div>
      <PageHeader title="وثيقة جديدة" subtitle="ستبقى الوثيقة كمسودة بانتظار اعتماد المفتش" />

      <Card className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">عنوان الوثيقة</label>
            <input
              name="title"
              required
              value={form.title}
              onChange={handleChange}
              placeholder="مثال: مذكرة درس - الثورة الجزائرية"
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">المادة</label>
              <select
                name="subject"
                value={form.subject}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {subjects.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">المستوى</label>
              <select
                name="level"
                value={form.level}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {levels.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">النوع</label>
              <select
                name="type"
                value={form.type}
                onChange={handleChange}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm"
              >
                {types.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">المحتوى</label>
            <textarea
              name="content"
              required
              rows={12}
              value={form.content}
              onChange={handleChange}
              placeholder="اكتب محتوى الوثيقة هنا، أو استخدم المساعد الذكي لتوليد محتوى جاهز ثم انسخه هنا..."
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm leading-relaxed focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </div>

          {create.error && (
            <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {create.error.message}
            </div>
          )}

          <div className="flex gap-3">
            <Button type="submit" disabled={create.isLoading}>
              {create.isLoading ? "جارٍ الحفظ..." : "حفظ كمسودة"}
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
