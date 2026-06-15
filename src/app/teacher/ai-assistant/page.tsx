"use client";

import { useState } from "react";
import { Sparkles, Copy, Check, FileText } from "lucide-react";
import { Card, PageHeader, Button } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";
import { useRouter } from "next/navigation";

const subjects = [
  { value: "TARIKH", label: "تاريخ" },
  { value: "JOGHRAFIA", label: "جغرافيا" },
  { value: "TARBIA_MADANIA", label: "تربية مدنية" },
];

const levels = [
  { value: "MOTAWASSIT", label: "متوسط" },
  { value: "THANAWI", label: "ثانوي" },
];

type Tab = "lesson" | "exam" | "integration" | "improve";

const tabs: { id: Tab; label: string }[] = [
  { id: "lesson", label: "مذكرة درس" },
  { id: "exam", label: "فرض/اختبار" },
  { id: "integration", label: "وضعية إدماجية" },
  { id: "improve", label: "تحسين نص" },
];

export default function AiAssistantPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("lesson");
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);

  // Lesson form
  const [lessonForm, setLessonForm] = useState({ subject: "TARIKH", level: "MOTAWASSIT", topic: "", notes: "" });
  // Exam form
  const [examForm, setExamForm] = useState({ subject: "TARIKH", level: "MOTAWASSIT", topicsRaw: "", duration: "" });
  // Integration form
  const [integrationForm, setIntegrationForm] = useState({ subject: "TARIKH", level: "MOTAWASSIT", topic: "" });
  // Improve form
  const [improveForm, setImproveForm] = useState({ content: "", instructions: "" });

  const generateLesson = trpc.ai.generateLesson.useMutation({ onSuccess: (r) => setResult(r.content) });
  const generateExam = trpc.ai.generateExam.useMutation({ onSuccess: (r) => setResult(r.content) });
  const generateIntegration = trpc.ai.generateIntegrationSituation.useMutation({ onSuccess: (r) => setResult(r.content) });
  const improveContent = trpc.ai.improveContent.useMutation({ onSuccess: (r) => setResult(r.content) });

  const isLoading =
    generateLesson.isLoading || generateExam.isLoading || generateIntegration.isLoading || improveContent.isLoading;

  const error =
    generateLesson.error || generateExam.error || generateIntegration.error || improveContent.error;

  function handleGenerate() {
    setResult("");
    if (tab === "lesson") {
      generateLesson.mutate(lessonForm as any);
    } else if (tab === "exam") {
      const topics = examForm.topicsRaw.split(",").map((t) => t.trim()).filter(Boolean);
      generateExam.mutate({ subject: examForm.subject as any, level: examForm.level as any, topics, duration: examForm.duration || undefined });
    } else if (tab === "integration") {
      generateIntegration.mutate(integrationForm as any);
    } else {
      improveContent.mutate({ content: improveForm.content, instructions: improveForm.instructions || undefined });
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div>
      <PageHeader
        title="المساعد الذكي"
        subtitle="أداة مساعدة للأستاذ - ليست بديلاً عنه. راجع وعدّل المحتوى المُولّد قبل استخدامه."
      />

      <div className="mb-4 flex gap-2 overflow-x-auto">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => { setTab(t.id); setResult(""); }}
            className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? "bg-emerald-700 text-white" : "bg-white text-slate-600 border border-slate-200"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          {tab === "lesson" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={lessonForm.subject}
                  onChange={(e) => setLessonForm({ ...lessonForm, subject: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {subjects.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <select
                  value={lessonForm.level}
                  onChange={(e) => setLessonForm({ ...lessonForm, level: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {levels.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">موضوع الدرس</label>
                <input
                  value={lessonForm.topic}
                  onChange={(e) => setLessonForm({ ...lessonForm, topic: e.target.value })}
                  placeholder="مثال: مظاهر الاستعمار الفرنسي بالجزائر"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">ملاحظات إضافية (اختياري)</label>
                <textarea
                  rows={3}
                  value={lessonForm.notes}
                  onChange={(e) => setLessonForm({ ...lessonForm, notes: e.target.value })}
                  placeholder="مثال: التركيز على البعد الاقتصادي، مدة الحصة ساعة واحدة..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {tab === "exam" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={examForm.subject}
                  onChange={(e) => setExamForm({ ...examForm, subject: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {subjects.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <select
                  value={examForm.level}
                  onChange={(e) => setExamForm({ ...examForm, level: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {levels.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">المواضيع (مفصولة بفاصلة)</label>
                <input
                  value={examForm.topicsRaw}
                  onChange={(e) => setExamForm({ ...examForm, topicsRaw: e.target.value })}
                  placeholder="مثال: الحرب العالمية الثانية، تأسيس جامعة الدول العربية"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">المدة الزمنية (اختياري)</label>
                <input
                  value={examForm.duration}
                  onChange={(e) => setExamForm({ ...examForm, duration: e.target.value })}
                  placeholder="مثال: ساعة واحدة"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {tab === "integration" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={integrationForm.subject}
                  onChange={(e) => setIntegrationForm({ ...integrationForm, subject: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {subjects.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <select
                  value={integrationForm.level}
                  onChange={(e) => setIntegrationForm({ ...integrationForm, level: e.target.value })}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {levels.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">الموضوع</label>
                <input
                  value={integrationForm.topic}
                  onChange={(e) => setIntegrationForm({ ...integrationForm, topic: e.target.value })}
                  placeholder="مثال: دور المرأة الجزائرية في الثورة"
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {tab === "improve" && (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">النص المطلوب تحسينه</label>
                <textarea
                  rows={8}
                  value={improveForm.content}
                  onChange={(e) => setImproveForm({ ...improveForm, content: e.target.value })}
                  placeholder="الصق هنا النص الذي تريد تحسينه..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">تعليمات التحسين (اختياري)</label>
                <input
                  value={improveForm.instructions}
                  onChange={(e) => setImproveForm({ ...improveForm, instructions: e.target.value })}
                  placeholder="مثال: تبسيط اللغة، إعادة تنظيم الأفكار..."
                  className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm"
                />
              </div>
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {error.message}
            </div>
          )}

          <Button onClick={handleGenerate} disabled={isLoading} className="mt-4 w-full">
            <span className="flex items-center justify-center gap-2">
              <Sparkles size={16} />
              {isLoading ? "جارٍ التوليد..." : "توليد المحتوى"}
            </span>
          </Button>
        </Card>

        <Card className="flex flex-col">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">النتيجة</h3>
            {result && (
              <div className="flex gap-2">
                <button onClick={handleCopy} className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs hover:bg-slate-50">
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                  {copied ? "تم النسخ" : "نسخ"}
                </button>
              </div>
            )}
          </div>

          {!result ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
              ستظهر النتيجة هنا بعد التوليد
            </div>
          ) : (
            <div className="max-h-[600px] flex-1 overflow-y-auto whitespace-pre-wrap text-sm leading-relaxed text-slate-700 scrollbar-thin">
              {result}
            </div>
          )}

          {result && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <p className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                <FileText size={14} /> يمكنك نسخ هذا المحتوى وإضافته كوثيقة جديدة لاعتماده من المفتش
              </p>
              <Button variant="secondary" onClick={() => router.push("/teacher/documents/new")}>
                إنشاء وثيقة من هذا المحتوى
              </Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
