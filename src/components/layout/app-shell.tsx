"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LayoutDashboard, FileText, Ticket, Sparkles, Users,
  Bell, LogOut, GraduationCap, Mail, Download,
} from "lucide-react";
import { trpc } from "@/lib/trpc";

const teacherLinks = [
  { href: "/teacher/dashboard", label: "الرئيسية", icon: LayoutDashboard },
  { href: "/teacher/documents", label: "وثائقي", icon: FileText },
  { href: "/teacher/ai-assistant", label: "المساعد الذكي", icon: Sparkles },
  { href: "/teacher/tickets", label: "انشغالاتي", icon: Ticket },
];

const inspectorLinks = [
  { href: "/inspector/dashboard", label: "لوحة التحكم", icon: LayoutDashboard },
  { href: "/inspector/users", label: "إدارة المستخدمين", icon: Users },
  { href: "/inspector/invitations", label: "الدعوات", icon: Mail },
  { href: "/inspector/tickets", label: "الانشغالات", icon: Ticket },
  { href: "/inspector/documents", label: "الوثائق", icon: FileText },
  { href: "/inspector/export", label: "تصدير التقارير", icon: Download },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const role = (session?.user as any)?.role;
  const links = role === "INSPECTOR" ? inspectorLinks : teacherLinks;

  const { data: unread } = trpc.notifications.unreadCount.useQuery(undefined, {
    enabled: !!session,
    refetchInterval: 30000,
  });

  const notifHref = role === "INSPECTOR" ? "/inspector/notifications" : "/teacher/notifications";

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Sidebar */}
      <aside className="flex w-64 shrink-0 flex-col border-l border-slate-200 bg-white shadow-sm">
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-slate-200 p-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-700 text-white">
            <GraduationCap size={22} />
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">منصة الاجتماعيات</p>
            <p className="text-xs text-slate-500">المقاطعة الأولى ورقلة</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {links.map((link) => {
            const Icon = link.icon;
            const active = pathname?.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-emerald-50 text-emerald-800"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <Icon size={18} className={active ? "text-emerald-700" : ""} />
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* User footer */}
        <div className="border-t border-slate-200 p-3">
          <div className="mb-1 flex items-center gap-3 rounded-xl px-3 py-2">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-bold text-emerald-800">
              {session?.user?.name?.charAt(0) ?? "؟"}
            </div>
            <div className="overflow-hidden">
              <p className="truncate text-sm font-semibold">{session?.user?.name}</p>
              <p className="truncate text-xs text-slate-500">
                {role === "INSPECTOR" ? "مفتش المقاطعة" : "أستاذ"}
              </p>
            </div>
          </div>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50"
          >
            <LogOut size={18} />
            تسجيل الخروج
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-3 shadow-sm">
          <div />
          <Link href={notifHref} className="relative rounded-full p-2 hover:bg-slate-100">
            <Bell size={20} className="text-slate-600" />
            {!!unread && unread > 0 && (
              <span className="absolute -top-0.5 -left-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
