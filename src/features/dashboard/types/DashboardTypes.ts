export interface DashboardTicketItem {
  id: string;
  customerName: string;
  source: "SELF" | "WALK_IN";
  joinedAt: string;
  calledAt: string | null;
}

export interface DashboardState {
  barberId: string;
  barberName: string;
  queueId: string;
  joinSlug: string;
  isOpen: boolean;
  avgServiceMinutes: number;
  servedCount: number;
  servedToday: number;
  serving: DashboardTicketItem | null;
  waiting: DashboardTicketItem[];
}

export type DashboardMutationResult =
  | { ok: true; state: DashboardState }
  | {
      ok: false;
      code: "UNAUTHENTICATED" | "FORBIDDEN" | "INVALID_INPUT" | "UNKNOWN";
      error: string;
    };

export type NextCustomerResult = DashboardMutationResult;
