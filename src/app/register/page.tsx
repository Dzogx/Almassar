"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { GraduationCap, CheckCircle2, Lock } from "lucide-react";
import { Button, Card } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    school: "",
    employeeId: "",
    invitationCode: searchParams?.get("invite") ?? "",
  });
  const [submitted, setSubmitted] = useState(false);
  const [pwErrors, setPwErrors] = useState<string[]>([]);

  const register = trpc.users.register.useMutation({
    onSuccess: () => setSubmitted(true),
  });

  // Auto-fill invitation code from URL
  useEffect(() => {
    const code = searchParams?.get("invite");
    if (code) setForm((f) => ({ ...f, invitationCode: code }));
  }, [searchParams]);

  function validatePassword(pw: string): string[] {
    const errors: string[] = [];
    if (pw.length < 8) errors.push("8 أحرف على الأقل");
    if (!/[A-Z]/.test(pw)) errors.push("حرف كبير واحد على الأقل");
    if (!/[0-9]/.test(pw)) errors.push("رقم واحد على الأقل");
    return errors;
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm({ ...form, [name]: value });
    if (name === "password") setPwErrors(validatePassword(value));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errors = validatePassword(form.password);
    if (errors.length) { setPwErrors(errors); return; }
    register.mutate({ ...form, clientIp: undefined });
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-4">
        <Card className="w-full max-w-md text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={28} />
          </div>
          <h1 className="text-lg font-bold">تم استلام طلبك بنجاح</h1>
          <p className="mt-2 text-sm text-slate-600">
            طلب تسجيلك قيد المراجعة من قبل مفتش المقاطعة الأولى ورقلة. سيتم إشعارك عند الموافقة.
          </p>
          <Link href="/login">
            <Button className="mt-4 w-full">العودة لتسجيل الدخول</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-4">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-700 text-white">
            <GraduationCap size={28} />
          </div>
          <h1 className="text-xl font-bold">طلب تسجيل أستاذ</h1>
          <p className="mt-1 text-sm text-slate-500">مخصص حصريًا لأساتذة الاجتماعيات بالمقاطعة الأولى ورقلة</p>
        </div>

        {/* تنبيه نظام الدعوات */}
        <div className="mb-4 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3">
          <Lock size={16} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="text-xs text-amber-800">
            هذه المنصة مغلقة وتتطلب <strong>رمز دعوة</strong> صادر عن مفتش المقاطعة. التسجيل بدون دعوة غير مسموح.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              رمز الدعوة <span className="text-rose-600">*</span>
            </label>
            <input
              name="invitationCode"
              required
              value={form.invitationCode}
              onChange={handleChange}
              placeholder="أدخل رمز الدعوة الذي أرسله لك المفتش"
              className={`w-full rounded-xl border px-4 py-2.5 text-sm font-mono focus:outline-none focus:ring-1 focus:ring-emerald-600 ${
                form.invitationCode ? "border-emerald-400 bg-emerald-50" : "border-slate-300"
              }`}
            />
          </div>

          {[
            { label: "الاسم الكامل", name: "name", type: "text", placeholder: "" },
            { label: "البريد الإلكتروني", name: "email", type: "email", placeholder: "example@education.dz" },
            { label: "المؤسسة (المتوسطة)", name: "school", type: "text", placeholder: "متوسطة ..." },
            { label: "الرقم الوظيفي", name: "employeeId", type: "text", placeholder: "" },
          ].map((field) => (
            <div key={field.name}>
              <label className="mb-1 block text-sm font-medium text-slate-700">{field.label}</label>
              <input
                name={field.name}
                type={field.type}
                required
                value={(form as any)[field.name]}
                onChange={handleChange}
                placeholder={field.placeholder}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
              />
            </div>
          ))}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">كلمة المرور</label>
            <input
              name="password"
              type="password"
              required
              value={form.password}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            {pwErrors.length > 0 && (
              <ul className="mt-1 space-y-0.5">
                {pwErrors.map((e) => (
                  <li key={e} className="text-xs text-rose-600">• {e}</li>
                ))}
              </ul>
            )}
          </div>

          {register.error && (
            <div className="rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
              {register.error.message}
            </div>
          )}

          <Button type="submit" className="w-full" disabled={register.isLoading}>
            {register.isLoading ? "جارٍ الإرسال..." : "إرسال طلب التسجيل"}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          لديك حساب؟{" "}
          <Link href="/login" className="font-semibold text-emerald-700 hover:underline">
            تسجيل الدخول
          </Link>
        </p>
      </Card>
    </div>
  );
}
