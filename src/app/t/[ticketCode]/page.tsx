import { LiveTicketView } from "@/features/queue/components/LiveTicketView";
import { getTicketStatus } from "@/features/queue/services/QueueService";

export const dynamic = "force-dynamic";

export default async function LiveTicketPage({
  params,
}: {
  params: Promise<{ ticketCode: string }>;
}) {
  const { ticketCode } = await params;
  const ticket = await getTicketStatus(ticketCode);

  return <LiveTicketView initialTicket={ticket} />;
}
