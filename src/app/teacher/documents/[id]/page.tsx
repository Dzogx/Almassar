"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Card, PageHeader, Badge, Button } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

export default function DocumentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: session } = useSession();
  const utils = trpc.useContext();

  const { data: doc, isLoading } = trpc.documents.byId.useQuery({ id });
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  useEffect(() => {
    if (doc) {
      setTitle(doc.title);
      setContent(doc.content);
    }
  }, [doc]);

  const update = trpc.documents.update.useMutation({
    onSuccess: () => {
      utils.documents.byId.invalidate({ id });
      setEditing(false);
    },
  });

  if (isLoading) return <p className="text-sm text-slate-500">جارٍ التحميل...</p>;
  if (!doc) return <p className="text-sm text-rose-600">الوثيقة غير موجودة</p>;

  const isOwner = (session?.user as any)?.id === doc.authorId;
  const canEdit = isOwner && doc.status === "DRAFT";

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
        {editing ? (
          <div className="space-y-4">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold"
            />
            <textarea
              rows={16}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm leading-relaxed"
            />
            <div className="flex gap-3">
              <Button
                onClick={() => update.mutate({ id, title, content })}
                disabled={update.isLoading}
              >
                {update.isLoading ? "جارٍ الحفظ..." : "حفظ التعديلات"}
              </Button>
              <Button variant="secondary" onClick={() => setEditing(false)}>
                إلغاء
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {doc.content}
            </div>
            {canEdit && (
              <div className="mt-6">
                <Button onClick={() => setEditing(true)}>تعديل المسودة</Button>
              </div>
            )}
            {doc.status === "APPROVED" && isOwner && (
              <p className="mt-4 text-xs text-slate-400">
                هذه الوثيقة معتمدة ولا يمكن تعديلها. للتعديل، يرجى التواصل مع المفتش عبر الانشغالات.
              </p>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
