"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { Send, Sparkles } from "lucide-react";
import { Card, PageHeader, Badge, Button } from "@/components/ui/core";
import { trpc } from "@/lib/trpc";

const typeLabels: Record<string, string> = {
  LESSON_REQUEST: "طلب مذكرة",
  EXAM_REQUEST: "طلب فرض",
  PEDAGOGY_QUESTION: "سؤال بيداغوجي",
  ISSUE: "مشكلة/إشكال",
};

export function TicketThread({ ticketId }: { ticketId: string }) {
  const { data: session } = useSession();
  const utils = trpc.useContext();
  const role = (session?.user as any)?.role;

  const { data: ticket, isLoading } = trpc.tickets.byId.useQuery({ id: ticketId });
  const [reply, setReply] = useState("");

  const sendReply = trpc.tickets.reply.useMutation({
    onSuccess: () => {
      utils.tickets.byId.invalidate({ id: ticketId });
      setReply("");
    },
  });

  const resolve = trpc.tickets.resolve.useMutation({
    onSuccess: () => utils.tickets.byId.invalidate({ id: ticketId }),
  });

  const draftResponse = trpc.ai.draftTicketResponse.useMutation({
    onSuccess: (r) => setReply(r.content),
  });

  if (isLoading) return <p className="text-sm text-slate-500">جارٍ التحميل...</p>;
  if (!ticket) return <p className="text-sm text-rose-600">الانشغال غير موجود</p>;

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <PageHeader
          title={ticket.title}
          subtitle={`${ticket.createdBy.name} - ${ticket.createdBy.school}`}
        />
        <div className="flex gap-1.5">
          <Badge value={ticket.type} />
          <Badge value={ticket.status} />
        </div>
      </div>

      <Card className="mb-4">
        <p className="text-xs font-semibold text-slate-400">{typeLabels[ticket.type]}</p>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{ticket.content}</p>
      </Card>

      {ticket.responses.length > 0 && (
        <div className="mb-4 space-y-3">
          {ticket.responses.map((r: any) => (
            <Card
              key={r.id}
              className={r.author.role === "INSPECTOR" ? "border-emerald-200 bg-emerald-50/40" : ""}
            >
              <div className="mb-1 flex items-center gap-2">
                <span className="text-sm font-bold">{r.author.name}</span>
                <Badge value={r.author.role} />
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{r.content}</p>
            </Card>
          ))}
        </div>
      )}

      {ticket.status !== "RESOLVED" && (
        <Card>
          <label className="mb-1 block text-sm font-medium text-slate-700">إضافة رد</label>
          <textarea
            rows={4}
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            placeholder="اكتب ردك هنا..."
            className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-sm leading-relaxed"
          />

          {draftResponse.error && (
            <div className="mt-2 rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-700">
              {draftResponse.error.message}
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-3">
            <Button
              onClick={() => sendReply.mutate({ ticketId, content: reply })}
              disabled={!reply.trim() || sendReply.isLoading}
            >
              <span className="flex items-center gap-2">
                <Send size={16} /> {sendReply.isLoading ? "جارٍ الإرسال..." : "إرسال الرد"}
              </span>
            </Button>

            {role === "INSPECTOR" && (
              <>
                <Button
                  variant="secondary"
                  onClick={() =>
                    draftResponse.mutate({ ticketContent: ticket.content, ticketType: ticket.type })
                  }
                  disabled={draftResponse.isLoading}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles size={16} />
                    {draftResponse.isLoading ? "جارٍ التوليد..." : "صياغة رد بالذكاء الاصطناعي"}
                  </span>
                </Button>

                <Button
                  variant="danger"
                  onClick={() => resolve.mutate({ ticketId, response: reply || undefined })}
                  disabled={resolve.isLoading}
                >
                  {resolve.isLoading ? "جارٍ الإغلاق..." : "إغلاق وحل الانشغال"}
                </Button>
              </>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
