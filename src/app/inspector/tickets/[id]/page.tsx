"use client";

import { useParams } from "next/navigation";
import { TicketThread } from "@/components/tickets/ticket-thread";

export default function InspectorTicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  return <TicketThread ticketId={id} />;
}
