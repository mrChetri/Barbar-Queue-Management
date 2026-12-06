export type TicketStatusValue = "WAITING" | "SERVING" | "DONE" | "REMOVED";

export interface PublicQueueSummary {
  barberName: string;
  shopName: string | null;
  joinSlug: string;
  isOpen: boolean;
  waitingCount: number;
  estimatedWaitMinutes: number;
  estimatedWaitLabel: string;
}

export type JoinQueueResult =
  | { ok: true; ticketCode: string }
  | {
      ok: false;
      code: "INVALID_INPUT" | "NOT_FOUND" | "QUEUE_CLOSED" | "UNKNOWN";
      error: string;
    };

export interface TicketStatusPayload {
  ticketCode: string;
  customerName: string;
  status: TicketStatusValue;
  position: number | null;
  estimatedWaitMinutes: number;
  estimatedWaitLabel: string;
  barberName: string;
  shopName: string | null;
  joinSlug: string;
}
