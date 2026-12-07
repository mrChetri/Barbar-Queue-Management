"use client";

import { UserButton } from "@clerk/nextjs";
import {
  ArrowRight,
  Clock,
  Loader2,
  QrCode,
  RotateCcw,
  Scissors,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { addWalkInAction } from "@/features/dashboard/actions/addWalkInAction";
import { nextCustomerAction } from "@/features/dashboard/actions/nextCustomerAction";
import { regenerateQrAction } from "@/features/dashboard/actions/regenerateQrAction";
import { removeTicketAction } from "@/features/dashboard/actions/removeTicketAction";
import { toggleQueueOpenAction } from "@/features/dashboard/actions/toggleQueueOpenAction";
import { QrCodeDialog } from "@/features/dashboard/components/QrCodeDialog";
import { RemoveTicketDialog } from "@/features/dashboard/components/RemoveTicketDialog";
import { WalkInDialog } from "@/features/dashboard/components/WalkInDialog";
import type {
  DashboardMutationResult,
  DashboardState,
  DashboardTicketItem,
} from "@/features/dashboard/types/DashboardTypes";
import { GlassCard } from "@/shared/components/GlassCard";
import { Button } from "@/shared/components/ui/Button";

const POLL_INTERVAL_MS = 30_000;
const TIMER_TICK_MS = 30_000;

function formatElapsedMinutes(isoTimestamp: string | null, nowMs: number): number {
  if (!isoTimestamp) {
    return 0;
  }
  const diffMs = nowMs - new Date(isoTimestamp).getTime();
  return Math.max(0, Math.floor(diffMs / 60_000));
}

function getNextButtonLabel(state: DashboardState): string {
  if (state.serving && state.waiting.length > 0) {
    return "Next Customer";
  }
  if (!state.serving && state.waiting.length > 0) {
    return "Call First Customer";
  }
  if (state.serving && state.waiting.length === 0) {
    return "Finish Current Customer";
  }
  return "No One Waiting";
}

function WalkInBadge() {
  return (
    <span className="inline-block rounded-full border border-gold/40 bg-gold/15 px-2 py-0.5 text-xs font-semibold text-gold">
      Walk-in
    </span>
  );
}

export interface BarberDashboardViewProps {
  initialState: DashboardState;
  clerkEnabled: boolean;
}

/** Barber daily control center: Now Serving, atomic Next CTA, and FIFO waiting timeline. */
export function BarberDashboardView({
  initialState,
  clerkEnabled,
}: BarberDashboardViewProps) {
  const [previousInitialState, setPreviousInitialState] =
    useState<DashboardState>(initialState);
  const [state, setState] = useState<DashboardState>(initialState);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [isMutating, setIsMutating] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [pendingRemoval, setPendingRemoval] = useState<{
    ticket: DashboardTicketItem;
    isServing: boolean;
  } | null>(null);
  const mutationLockRef = useRef(false);
  const isFetchingRef = useRef(false);
  const stateEpochRef = useRef(0);

  // Sync local state when server-rendered initialState prop changes (React 19 pattern).
  if (initialState !== previousInitialState) {
    setPreviousInitialState(initialState);
    setState(initialState);
  }

  const refreshDashboard = useCallback(async () => {
    if (isFetchingRef.current) {
      return;
    }
    const requestEpoch = stateEpochRef.current;
    isFetchingRef.current = true;
    try {
      const response = await fetch("/api/dashboard", { cache: "no-store" });
      if (!response.ok || stateEpochRef.current !== requestEpoch) {
        return;
      }
      const nextState = (await response.json()) as DashboardState;
      if (stateEpochRef.current !== requestEpoch) {
        return;
      }
      setState(nextState);
      setNowMs(Date.now());
    } catch {
      // Preserve last known dashboard state on transient network failure.
    } finally {
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    const timerId = setInterval(() => {
      setNowMs(Date.now());
    }, TIMER_TICK_MS);
    return () => clearInterval(timerId);
  }, []);

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const startPolling = () => {
      if (intervalId !== null) return;
      intervalId = setInterval(() => {
        void refreshDashboard();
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
        void refreshDashboard();
        startPolling();
      } else {
        stopPolling();
      }
    };

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        void refreshDashboard();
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
  }, [refreshDashboard]);

  async function runDashboardMutation(
    action: () => Promise<DashboardMutationResult>,
    fallbackError: string,
    onFailure: (message: string) => void,
  ): Promise<boolean> {
    if (mutationLockRef.current) {
      return false;
    }
    mutationLockRef.current = true;
    setIsMutating(true);
    setActionError(null);
    setDialogError(null);

    try {
      const result = await action();
      if (!result.ok) {
        onFailure(result.error);
        return false;
      }
      stateEpochRef.current += 1;
      setState(result.state);
      setNowMs(Date.now());
      return true;
    } catch {
      onFailure(fallbackError);
      return false;
    } finally {
      mutationLockRef.current = false;
      setIsMutating(false);
    }
  }

  async function handleNextCustomer() {
    await runDashboardMutation(
      () => nextCustomerAction({ queueId: state.queueId }),
      "Could not advance the queue. Please try again.",
      setActionError,
    );
  }

  async function handleAddWalkIn(customerName: string): Promise<string | null> {
    let errorMessage: string | null = null;
    await runDashboardMutation(
      () => addWalkInAction({ customerName, queueId: state.queueId }),
      "Could not add walk-in customer. Please try again.",
      (message) => {
        errorMessage = message;
      },
    );
    return errorMessage;
  }

  async function handleConfirmRemove() {
    if (!pendingRemoval) {
      return;
    }
    const succeeded = await runDashboardMutation(
      () => removeTicketAction({ ticketId: pendingRemoval.ticket.id }),
      "Could not remove customer. Please try again.",
      setDialogError,
    );
    if (succeeded) {
      setPendingRemoval(null);
    }
  }

  async function handleToggleOpen() {
    await runDashboardMutation(
      () =>
        toggleQueueOpenAction({
          isOpen: !state.isOpen,
          queueId: state.queueId,
        }),
      "Could not update queue availability. Please try again.",
      setActionError,
    );
  }

  async function handleRegenerateQr(): Promise<boolean> {
    return runDashboardMutation(
      () => regenerateQrAction({ queueId: state.queueId }),
      "Could not regenerate QR code. Please try again.",
      setDialogError,
    );
  }

  const nextLabel = getNextButtonLabel(state);
  const canAdvance = Boolean(state.serving || state.waiting.length > 0);
  const servingElapsed = state.serving
    ? formatElapsedMinutes(state.serving.calledAt, nowMs)
    : 0;

  return (
    <div className="ocean-backdrop min-h-dvh w-full overflow-x-hidden">
      <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-4 px-4 py-6 lg:max-w-4xl">
        <header className="ocean-hero-curve flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4 shadow-lg shadow-black/25">
          <div className="flex min-w-0 items-center gap-3">
            <div className="glass-card-elevated flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-cyan-glow/40">
              <Scissors aria-hidden="true" className="h-5 w-5 text-gold" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate font-display text-xl font-extrabold text-text-primary sm:text-2xl">
                {state.barberName}&apos;s Chair
              </h1>
              <span className="text-xs font-medium text-text-secondary">
                {state.isOpen ? "Accepting customers" : "Queue closed"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              role="switch"
              aria-checked={state.isOpen}
              aria-label="Accepting customers"
              disabled={isMutating}
              onClick={() => void handleToggleOpen()}
              className={
                state.isOpen
                  ? "inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-1.5 rounded-full border border-status-success/40 bg-status-success/15 px-3.5 text-sm font-semibold text-emerald-200 transition-colors hover:bg-status-success/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss disabled:opacity-50"
                  : "inline-flex min-h-11 min-w-11 cursor-pointer items-center gap-1.5 rounded-full border border-status-danger/40 bg-status-danger/15 px-3.5 text-sm font-semibold text-red-200 transition-colors hover:bg-status-danger/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss disabled:opacity-50"
              }
            >
              <span
                aria-hidden="true"
                className={
                  state.isOpen
                    ? "h-2 w-2 rounded-full bg-status-success"
                    : "h-2 w-2 rounded-full bg-status-danger"
                }
              />
              {state.isOpen ? "Open" : "Closed"}
            </button>

            <Button
              type="button"
              variant="outline"
              disabled={isMutating}
              onClick={() => {
                setDialogError(null);
                setIsQrOpen(true);
              }}
              className="min-h-11 min-w-11 px-3.5 text-sm"
            >
              <QrCode aria-hidden="true" className="h-4 w-4" />
              QR Code
            </Button>

            {clerkEnabled ? <UserButton /> : null}
          </div>
        </header>

        <div className="flex flex-col gap-4 lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
          <section className="flex flex-col gap-4 lg:col-span-5">
            <div aria-live="polite">
              <GlassCard elevated className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold tracking-widest text-text-muted uppercase">
                    Now Serving
                  </span>
                  {state.serving ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold tabular-nums">
                      <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                      In chair · {servingElapsed} min
                    </span>
                  ) : null}
                </div>

                {state.serving ? (
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate font-display text-3xl font-black text-text-primary">
                        {state.serving.customerName}
                      </p>
                      {state.serving.source === "WALK_IN" ? <WalkInBadge /> : null}
                    </div>
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={isMutating}
                      aria-label={`Remove ${state.serving.customerName}`}
                      onClick={() =>
                        setPendingRemoval({
                          ticket: state.serving!,
                          isServing: true,
                        })
                      }
                      className="min-h-11 min-w-11 shrink-0 px-3.5 text-sm"
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                ) : (
                  <p className="py-2 text-base font-medium text-text-secondary">
                    Chair is empty — ready for the next customer
                  </p>
                )}
              </GlassCard>
            </div>

            {actionError ? (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-2xl border border-status-danger/35 bg-status-danger/15 px-4 py-3 text-sm text-red-200"
              >
                <span>{actionError}</span>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void handleNextCustomer()}
                  disabled={isMutating || !canAdvance}
                >
                  <RotateCcw aria-hidden="true" className="h-4 w-4" />
                  Retry
                </Button>
              </div>
            ) : null}

            <Button
              type="button"
              variant="primary"
              size="lg"
              className="min-h-14 w-full"
              disabled={!canAdvance || isMutating}
              onClick={() => void handleNextCustomer()}
            >
              {isMutating ? (
                <>
                  <Loader2
                    aria-hidden="true"
                    className="h-5 w-5 animate-spin"
                  />
                  Updating...
                </>
              ) : (
                <>
                  {nextLabel}
                  {canAdvance ? (
                    <ArrowRight aria-hidden="true" className="h-5 w-5" />
                  ) : null}
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="gold"
              className="min-h-12 w-full"
              disabled={isMutating}
              onClick={() => setIsWalkInOpen(true)}
            >
              <UserPlus aria-hidden="true" className="h-5 w-5" />
              Add Walk-in
            </Button>

            <GlassCard className="grid grid-cols-3 gap-3 text-center">
              <div className="space-y-0.5">
                <p className="text-xs text-text-muted">Served today</p>
                <p className="font-display text-2xl font-black tabular-nums text-text-primary">
                  {state.servedToday}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-text-muted">Waiting now</p>
                <p className="font-display text-2xl font-black tabular-nums text-text-primary">
                  {state.waiting.length}
                </p>
              </div>
              <div className="space-y-0.5">
                <p className="text-xs text-text-muted">Pace</p>
                <p className="font-display text-sm font-extrabold text-gold pt-1.5">
                  Avg ~{Math.round(state.avgServiceMinutes)} min
                </p>
              </div>
            </GlassCard>
          </section>

          <section className="flex flex-col gap-3 lg:col-span-7">
            <div className="flex items-center justify-between px-1">
              <h2 className="font-display flex items-center gap-2 text-lg font-extrabold text-text-primary">
                <Users aria-hidden="true" className="h-5 w-5 text-cyan-glow" />
                Waiting Line ({state.waiting.length})
              </h2>
            </div>

            {state.waiting.length === 0 ? (
              <GlassCard className="py-8 text-center">
                <p className="text-base text-text-secondary">
                  No one waiting right now. Share your QR code or add a walk-in.
                </p>
              </GlassCard>
            ) : (
              <div className="relative pl-6">
                <div
                  aria-hidden="true"
                  className="absolute top-4 bottom-4 left-2.5 w-px border-l border-dashed border-cyan-glow/40"
                />
                <ul className="flex flex-col gap-3">
                  <AnimatePresence initial={false}>
                    {state.waiting.map((ticket, index) => {
                      const waitingMinutes = formatElapsedMinutes(
                        ticket.joinedAt,
                        nowMs,
                      );
                      return (
                        <motion.li
                          key={ticket.id}
                          layout
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -8 }}
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="relative"
                        >
                          <span
                            aria-hidden="true"
                            className={
                              index === 0
                                ? "absolute top-6 -left-5 h-3 w-3 rounded-full border-2 border-abyss bg-gold shadow-sm shadow-gold/60"
                                : "absolute top-6 -left-5 h-3 w-3 rounded-full border-2 border-abyss bg-cyan-glow"
                            }
                          />
                          <GlassCard className="flex items-center justify-between gap-3 p-4">
                            <div className="flex min-w-0 items-center gap-3">
                              <span className="font-display flex h-8 min-w-8 shrink-0 items-center justify-center rounded-full bg-white/10 px-2 text-sm font-extrabold tabular-nums text-text-primary">
                                #{index + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="truncate text-base font-semibold text-text-primary">
                                    {ticket.customerName}
                                  </p>
                                  {ticket.source === "WALK_IN" ? (
                                    <WalkInBadge />
                                  ) : null}
                                </div>
                                <p className="text-xs text-text-muted tabular-nums">
                                  Waiting {waitingMinutes} min
                                </p>
                              </div>
                            </div>
                            <Button
                              type="button"
                              variant="destructive"
                              disabled={isMutating}
                              aria-label={`Remove ${ticket.customerName}`}
                              onClick={() =>
                                setPendingRemoval({ ticket, isServing: false })
                              }
                              className="min-h-11 min-w-11 shrink-0 px-3.5 text-sm"
                            >
                              <Trash2 aria-hidden="true" className="h-4 w-4" />
                              Remove
                            </Button>
                          </GlassCard>
                        </motion.li>
                      );
                    })}
                  </AnimatePresence>
                </ul>
              </div>
            )}
          </section>
        </div>
      </main>

      <WalkInDialog
        open={isWalkInOpen}
        isSubmitting={isMutating}
        onClose={() => setIsWalkInOpen(false)}
        onSubmit={handleAddWalkIn}
      />

      <RemoveTicketDialog
        ticket={pendingRemoval?.ticket ?? null}
        isServing={pendingRemoval?.isServing ?? false}
        isSubmitting={isMutating}
        error={dialogError}
        onCancel={() => {
          setDialogError(null);
          setPendingRemoval(null);
        }}
        onConfirm={() => void handleConfirmRemove()}
      />

      <QrCodeDialog
        open={isQrOpen}
        joinSlug={state.joinSlug}
        barberName={state.barberName}
        isSubmitting={isMutating}
        error={dialogError}
        onClose={() => {
          setDialogError(null);
          setIsQrOpen(false);
        }}
        onRegenerate={handleRegenerateQr}
      />
    </div>
  );
}
