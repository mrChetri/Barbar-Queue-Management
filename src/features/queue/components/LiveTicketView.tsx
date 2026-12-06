"use client";

import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  UserPlus,
  WifiOff,
  XCircle,
} from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { TicketStatusPayload } from "@/features/queue/types/QueueTypes";
import {
  clearSavedTicketCode,
  getSavedTicketCode,
} from "@/features/queue/utils/ticketStorage";
import { GlassCard } from "@/shared/components/GlassCard";
import { OceanShell } from "@/shared/components/OceanShell";
import { buttonVariants } from "@/shared/components/ui/Button";
import { cn } from "@/shared/utils/cn";

const POLL_INTERVAL_MS = 30_000;

function formatOrdinal(value: number): string {
  const mod100 = value % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${value}th`;
  }
  switch (value % 10) {
    case 1:
      return `${value}st`;
    case 2:
      return `${value}nd`;
    case 3:
      return `${value}rd`;
    default:
      return `${value}th`;
  }
}

function computeProgressPercent(ticket: TicketStatusPayload): number {
  if (ticket.status === "SERVING") {
    return 100;
  }
  if (ticket.status !== "WAITING" || ticket.position === null) {
    return 0;
  }
  if (ticket.position <= 1) {
    return 92;
  }
  return Math.max(15, Math.min(88, Math.round((1 / ticket.position) * 100)));
}

export interface LiveTicketViewProps {
  initialTicket: TicketStatusPayload | null;
}

/** Customer live ticket screen with visibility-aware 30-second polling. */
export function LiveTicketView({ initialTicket }: LiveTicketViewProps) {
  const [prevInitialTicket, setPrevInitialTicket] =
    useState<TicketStatusPayload | null>(initialTicket);
  const [ticket, setTicket] = useState<TicketStatusPayload | null>(
    initialTicket,
  );
  const [isReconnecting, setIsReconnecting] = useState(false);
  const isFetchingRef = useRef(false);

  if (initialTicket !== prevInitialTicket) {
    setPrevInitialTicket(initialTicket);
    setTicket(initialTicket);
  }

  // Clear localStorage when ticket reaches a terminal state (DONE or REMOVED).
  useEffect(() => {
    if (!ticket) {
      return;
    }
    if (ticket.status === "DONE" || ticket.status === "REMOVED") {
      const saved = getSavedTicketCode(ticket.joinSlug);
      if (saved === ticket.ticketCode) {
        clearSavedTicketCode(ticket.joinSlug);
      }
    }
  }, [ticket]);

  const ticketCode = ticket?.ticketCode ?? null;
  const ticketStatus = ticket?.status ?? null;
  const isActive = ticketStatus === "WAITING" || ticketStatus === "SERVING";

  const refreshTicket = useCallback(async () => {
    if (!ticketCode || isFetchingRef.current) {
      return;
    }
    isFetchingRef.current = true;
    try {
      const response = await fetch(
        `/api/t/${encodeURIComponent(ticketCode)}`,
        { cache: "no-store" },
      );
      if (response.status === 404) {
        setTicket(null);
        setIsReconnecting(false);
        return;
      }
      if (!response.ok) {
        setIsReconnecting(true);
        return;
      }
      const nextTicket = (await response.json()) as TicketStatusPayload;
      setTicket(nextTicket);
      setIsReconnecting(false);
    } catch {
      setIsReconnecting(true);
    } finally {
      isFetchingRef.current = false;
    }
  }, [ticketCode]);

  useEffect(() => {
    if (!ticketCode || !isActive) {
      return;
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      if (intervalId !== null) {
        return;
      }
      intervalId = setInterval(() => {
        void refreshTicket();
      }, POLL_INTERVAL_MS);
    };

    const stopPolling = () => {
      if (intervalId !== null) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshTicket();
        startPolling();
      } else {
        stopPolling();
      }
    };

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        void refreshTicket();
      }
    };

    if (document.visibilityState === "visible") {
      startPolling();
    }

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      stopPolling();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [ticketCode, isActive, refreshTicket]);

  if (!ticket) {
    return (
      <OceanShell className="justify-center">
        <GlassCard elevated className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-danger/15 text-status-danger">
            <AlertCircle aria-hidden="true" className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-text-primary">
            Ticket Not Found
          </h1>
          <p className="text-base text-text-secondary">
            We couldn&apos;t find this ticket.
          </p>
        </GlassCard>
      </OceanShell>
    );
  }

  const progressPercent = computeProgressPercent(ticket);
  const isNext = ticket.status === "WAITING" && ticket.position === 1;
  const isServing = ticket.status === "SERVING";

  return (
    <OceanShell className="gap-4">
      <header className="flex flex-col gap-3 pt-2">
        <div className="flex items-start justify-between gap-3">
          <div>
            {ticket.shopName ? (
              <p className="text-xs font-semibold tracking-widest text-text-secondary uppercase">
                {ticket.shopName}
              </p>
            ) : null}
            <h1 className="font-display text-2xl font-extrabold text-text-primary">
              {ticket.barberName}&apos;s Queue
            </h1>
          </div>

          {isReconnecting ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-warning/40 bg-status-warning/15 px-3 py-1 text-xs font-semibold text-amber-200">
              <WifiOff aria-hidden="true" className="h-3.5 w-3.5" />
              Reconnecting...
            </span>
          ) : isActive ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-status-success/35 bg-status-success/15 px-3 py-1 text-xs font-semibold text-emerald-200">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-status-success"
              />
              Live
            </span>
          ) : null}
        </div>

        <div className="inline-flex w-fit items-center rounded-full border border-border-glass bg-white/10 px-3.5 py-1 text-sm font-medium text-text-secondary">
          Ticket for {ticket.customerName}
        </div>
      </header>

      <div aria-live="polite" className="flex flex-col gap-4">
        {ticket.status === "DONE" ? (
          <GlassCard elevated className="space-y-4 py-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-status-success/15 text-status-success">
              <CheckCircle2 aria-hidden="true" className="h-8 w-8" />
            </div>
            <h2 className="font-display text-3xl font-extrabold text-text-primary">
              Thanks for visiting!
            </h2>
            <p className="text-base text-text-secondary">
              Your haircut with {ticket.barberName} is complete.
            </p>
            <Link
              href={`/q/${ticket.joinSlug}`}
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              Back to Queue
            </Link>
          </GlassCard>
        ) : ticket.status === "REMOVED" ? (
          <GlassCard elevated className="space-y-4 py-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/10 text-text-secondary">
              <XCircle aria-hidden="true" className="h-8 w-8" />
            </div>
            <h2 className="font-display text-2xl font-extrabold text-text-primary">
              You were removed from the queue.
            </h2>
            <p className="text-sm text-text-muted">
              Need another spot? You can rejoin anytime.
            </p>
            <Link
              href={`/q/${ticket.joinSlug}`}
              className={cn(buttonVariants({ variant: "outline" }), "w-full")}
            >
              Back to Queue
            </Link>
          </GlassCard>
        ) : (
          <>
            <GlassCard elevated className="space-y-5">
              <div className="space-y-1 text-center">
                <p className="text-xs font-semibold tracking-widest text-text-muted uppercase">
                  Current Status
                </p>
                <h2 className="font-display text-4xl font-black tracking-tight text-text-primary">
                  {isServing
                    ? "It's Your Turn"
                    : isNext
                      ? "You're Next"
                      : `You're ${formatOrdinal(ticket.position ?? 1)}`}
                </h2>
                {!isServing ? (
                  <p className="inline-flex items-center justify-center gap-1.5 pt-1 text-base font-medium text-text-secondary">
                    <Clock aria-hidden="true" className="h-4 w-4 text-gold" />
                    <span>{ticket.estimatedWaitLabel}</span>
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-text-secondary">Queue Progress</span>
                  <span className="text-gold tabular-nums">
                    {isServing
                      ? "Now Serving"
                      : `${formatOrdinal(ticket.position ?? 1)} in line`}
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Queue Progress"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-3.5 w-full overflow-hidden rounded-full bg-white/15"
                >
                  <motion.div
                    initial={false}
                    animate={{ scaleX: progressPercent / 100 }}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    style={{ transformOrigin: "left" }}
                    className="h-full w-full rounded-full bg-gold"
                  />
                </div>
              </div>
            </GlassCard>

            {isServing ? (
              <GlassCard
                elevated
                className="border-gold/60 bg-gold/15 text-center shadow-lg shadow-gold/15"
              >
                <div className="flex flex-col items-center gap-2 py-2">
                  <Sparkles aria-hidden="true" className="h-7 w-7 text-gold" />
                  <p className="font-display text-xl font-extrabold text-text-primary">
                    It&apos;s your turn! Head to the chair.
                  </p>
                </div>
              </GlassCard>
            ) : isNext ? (
              <GlassCard
                elevated
                className="border-cyan-glow/50 bg-cyan-glow/15 text-center shadow-lg shadow-cyan-glow/15"
              >
                <p className="font-display text-lg font-extrabold text-text-primary">
                  You&apos;re next — get ready!
                </p>
              </GlassCard>
            ) : null}
          </>
        )}
      </div>

      {isActive ? (
        <footer className="mt-auto flex flex-col items-center gap-3 pt-4 pb-2 text-center">
          <p className="text-xs text-text-muted">
            This page updates automatically
          </p>
          <Link
            href={`/q/${ticket.joinSlug}?new=1`}
            className={cn(buttonVariants({ variant: "outline" }), "w-full")}
          >
            <UserPlus aria-hidden="true" className="h-4 w-4" />
            Join another person
          </Link>
        </footer>
      ) : null}
    </OceanShell>
  );
}
