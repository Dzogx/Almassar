"use client";

import Link from "next/link";
import { Bell, CheckCheck } from "lucide-react";
import { Card, PageHeader, Button, EmptyState } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

export function NotificationsList() {
  const utils = trpc.useContext();
  const { data: notifications, isLoading } = trpc.notifications.list.useQuery();

  const markAllAsRead = trpc.notifications.markAllAsRead.useMutation({
    onSuccess: () => {
      utils.notifications.list.invalidate();
      utils.notifications.unreadCount.invalidate();
    },
  });

  const markAsRead = trpc.notifications.markAsRead.useMutation({
    onSuccess: () => {
      utils.notifications.list.invalidate();
      utils.notifications.unreadCount.invalidate();
    },
  });

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <PageHeader title="الإشعارات" />
        <Button variant="secondary" onClick={() => markAllAsRead.mutate()}>
          <span className="flex items-center gap-2">
            <CheckCheck size={16} /> تعليم الكل كمقروء
          </span>
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-slate-500">جارٍ التحميل...</p>
      ) : !notifications?.length ? (
        <EmptyState message="لا توجد إشعارات." />
      ) : (
        <div className="space-y-2">
          {notifications.map((n: any) => {
            const content = (
              <Card
                className={`flex items-start gap-3 transition hover:border-emerald-300 ${
                  !n.read ? "border-emerald-200 bg-emerald-50/40" : ""
                }`}
              >
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <Bell size={14} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-semibold">{n.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600">{n.body}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(n.createdAt).toLocaleString("ar-DZ")}
                  </p>
                </div>
                {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-600" />}
              </Card>
            );

            if (n.link) {
              return (
                <Link key={n.id} href={n.link} onClick={() => !n.read && markAsRead.mutate({ id: n.id })}>
                  {content}
                </Link>
              );
            }

            return (
              <div key={n.id} onClick={() => !n.read && markAsRead.mutate({ id: n.id })}>
                {content}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
