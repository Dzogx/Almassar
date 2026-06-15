"use client";

import { useParams } from "next/navigation";
import { Check, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Card, PageHeader, Badge, Button } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

export default function InspectorDocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const utils = trpc.useContext();

  const { data: doc, isLoading } = trpc.documents.byId.useQuery({ id });

  const approve = trpc.documents.approve.useMutation({
    onSuccess: () => utils.documents.byId.invalidate({ id }),
  });

  const remove = trpc.documents.delete.useMutation({
    onSuccess: () => router.push("/inspector/documents"),
  });

  if (isLoading) return <p className="text-sm text-slate-500">جارٍ التحميل...</p>;
  if (!doc) return <p className="text-sm text-rose-600">الوثيقة غير موجودة</p>;

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <PageHeader title={doc.title} subtitle={`${doc.author.name} - ${doc.author.school}`} />
        <div className="flex gap-1.5">
          <Badge value={doc.subject} />
          <Badge value={doc.level} />
          <Badge value={doc.type} />
          <Badge value={doc.status} />
        </div>
      </div>

      <Card>
        <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
          {doc.content}
        </div>

        <div className="mt-6 flex gap-3">
          {doc.status === "DRAFT" && (
            <Button onClick={() => approve.mutate({ docId: doc.id })} disabled={approve.isLoading}>
              <span className="flex items-center gap-1.5">
                <Check size={14} /> اعتماد الوثيقة
              </span>
            </Button>
          )}
          <Button
            variant="danger"
            onClick={() => {
              if (confirm("هل أنت متأكد من حذف هذه الوثيقة؟")) {
                remove.mutate({ docId: doc.id });
              }
            }}
            disabled={remove.isLoading}
          >
            <span className="flex items-center gap-1.5">
              <Trash2 size={14} /> حذف
            </span>
          </Button>
        </div>
      </Card>
    </div>
  );
}
