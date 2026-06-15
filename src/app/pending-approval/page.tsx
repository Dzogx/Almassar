"use client";

import { signOut, useSession } from "next-auth/react";
import { Clock } from "lucide-react";
import { Button, Card } from "@/components/ui/core";

export default function PendingApprovalPage() {
  const { data: session } = useSession();
  const status = (session?.user as any)?.status;

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-amber-50 p-4">
      <Card className="w-full max-w-md text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
          <Clock size={28} />
        </div>
        <h1 className="text-lg font-bold">
          {status === "REJECTED" ? "تم رفض طلب التسجيل" : "حسابك قيد المراجعة"}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {status === "REJECTED"
            ? "للاستفسار، يرجى التواصل مع مفتش المقاطعة الأولى ورقلة."
            : "طلب تسجيلك قيد المراجعة من قبل مفتش المقاطعة. سيتم إشعارك بالبريد الإلكتروني عند الموافقة."}
        </p>
        <Button onClick={() => signOut({ callbackUrl: "/login" })} className="mt-4 w-full" variant="secondary">
          تسجيل الخروج
        </Button>
      </Card>
    </div>
  );
}
