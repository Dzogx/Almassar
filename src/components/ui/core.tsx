import { type ReactNode } from "react";

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function KpiCard({
  title,
  value,
  icon,
  accent = "primary",
}: {
  title: string;
  value: number | string | undefined;
  icon?: ReactNode;
  accent?: "primary" | "gold" | "red" | "blue";
}) {
  const accentMap = {
    primary: "bg-emerald-50 text-emerald-700",
    gold: "bg-amber-50 text-amber-700",
    red: "bg-rose-50 text-rose-700",
    blue: "bg-sky-50 text-sky-700",
  };
  return (
    <Card className="flex items-center justify-between">
      <div>
        <p className="text-sm text-slate-500">{title}</p>
        <p className="mt-1 text-2xl font-bold">{value ?? "—"}</p>
      </div>
      {icon && (
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${accentMap[accent]}`}>
          {icon}
        </div>
      )}
    </Card>
  );
}

const badgeStyles: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  ACTIVE: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
  DISABLED: "bg-slate-200 text-slate-700",
  OPEN: "bg-sky-100 text-sky-800",
  IN_PROGRESS: "bg-amber-100 text-amber-800",
  RESOLVED: "bg-emerald-100 text-emerald-800",
  DRAFT: "bg-slate-200 text-slate-700",
  APPROVED: "bg-emerald-100 text-emerald-800",
  EXPIRED: "bg-rose-100 text-rose-700",
  REVOKED: "bg-slate-300 text-slate-600",
  USED: "bg-violet-100 text-violet-800",
  INDIVIDUAL: "bg-sky-100 text-sky-800",
  BULK: "bg-violet-100 text-violet-800",
};

const badgeLabels: Record<string, string> = {
  PENDING: "قيد المراجعة",
  ACTIVE: "نشطة / مفعّل",
  REJECTED: "مرفوض",
  DISABLED: "معطّل",
  OPEN: "مفتوح",
  IN_PROGRESS: "قيد المعالجة",
  RESOLVED: "محلول",
  DRAFT: "مسودة",
  APPROVED: "معتمدة",
  EXPIRED: "منتهية الصلاحية",
  REVOKED: "ملغاة",
  USED: "مستخدمة",
  INDIVIDUAL: "فردية",
  BULK: "جماعية",
  TEACHER: "أستاذ",
  INSPECTOR: "مفتش",
  TARIKH: "تاريخ",
  JOGHRAFIA: "جغرافيا",
  TARBIA_MADANIA: "تربية مدنية",
  MOTAWASSIT: "متوسط",
  THANAWI: "ثانوي",
  LESSON: "مذكرة درس",
  EXAM: "فرض/اختبار",
  RESOURCE: "مورد تعليمي",
  LESSON_REQUEST: "طلب مذكرة",
  EXAM_REQUEST: "طلب فرض",
  PEDAGOGY_QUESTION: "سؤال بيداغوجي",
  ISSUE: "مشكلة/إشكال",
};

export function Badge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
        badgeStyles[value] ?? "bg-slate-100 text-slate-700"
      }`}
    >
      {badgeLabels[value] ?? value}
    </span>
  );
}

export function Button({
  children,
  onClick,
  variant = "primary",
  type = "button",
  disabled,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "secondary" | "danger" | "ghost";
  type?: "button" | "submit";
  disabled?: boolean;
  className?: string;
}) {
  const variants = {
    primary: "bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900",
    secondary: "bg-slate-100 text-slate-800 hover:bg-slate-200 border border-slate-200",
    danger: "bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800",
    ghost: "bg-transparent text-slate-700 hover:bg-slate-100",
  };
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function EmptyState({ message, icon }: { message: string; icon?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
      {icon && <div className="mb-3 text-slate-300">{icon}</div>}
      <p>{message}</p>
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
    </div>
  );
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (p: number) => void;
}) {
  if (totalPages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-center gap-3">
      <Button variant="secondary" onClick={() => onPageChange(page - 1)} disabled={page === 1}>
        السابق
      </Button>
      <span className="text-sm text-slate-600">
        {page} / {totalPages}
      </span>
      <Button
        variant="secondary"
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
      >
        التالي
      </Button>
    </div>
  );
}
