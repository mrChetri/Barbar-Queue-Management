"use client";

import {
  AlertCircle,
  Clock,
  Loader2,
  RotateCcw,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { joinQueueAction } from "@/features/queue/actions/joinQueueAction";
import { joinQueueSchema } from "@/features/queue/schemas/QueueSchemas";
import type { PublicQueueSummary } from "@/features/queue/types/QueueTypes";
import {
  clearSavedTicketCode,
  getSavedTicketCode,
  saveTicketCode,
} from "@/features/queue/utils/ticketStorage";
import { BarberEmblem } from "@/shared/components/BarberEmblem";
import { GlassCard } from "@/shared/components/GlassCard";
import { OceanShell } from "@/shared/components/OceanShell";
import { Button } from "@/shared/components/ui/Button";

export interface JoinQueueViewProps {
  summary: PublicQueueSummary | null;
  isNewPerson?: boolean;
}

/** Customer QR join screen: displays live queue wait summary and name join form. */
export function JoinQueueView({
  summary,
  isNewPerson = false,
}: JoinQueueViewProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [networkError, setNetworkError] = useState<string | null>(null);
  const [isClosedOverride, setIsClosedOverride] = useState(false);
  const [isInvalidOverride, setIsInvalidOverride] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingSaved, setIsCheckingSaved] = useState(false);
  const submitLockRef = useRef(false);

  useEffect(() => {
    if (!summary || isNewPerson) {
      return;
    }

    const savedCode = getSavedTicketCode(summary.joinSlug);
    if (!savedCode) {
      return;
    }

    let cancelled = false;

    void Promise.resolve()
      .then(() => {
        if (cancelled) return null;
        setIsCheckingSaved(true);
        return fetch(`/api/t/${encodeURIComponent(savedCode)}`, {
          cache: "no-store",
        });
      })
      .then(async (res) => {
        if (cancelled || !res) return;
        if (!res.ok) {
          clearSavedTicketCode(summary.joinSlug);
          setIsCheckingSaved(false);
          return;
        }
        const data = (await res.json()) as { status?: string };
        if (data.status === "WAITING" || data.status === "SERVING") {
          router.replace(`/t/${savedCode}`);
          return;
        }
        clearSavedTicketCode(summary.joinSlug);
        setIsCheckingSaved(false);
      })
      .catch(() => {
        if (!cancelled) {
          setIsCheckingSaved(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [summary, isNewPerson, router]);

  if (!summary || isInvalidOverride) {
    return (
      <OceanShell className="justify-center">
        <GlassCard elevated className="space-y-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-status-danger/15 text-status-danger">
            <AlertCircle aria-hidden="true" className="h-6 w-6" />
          </div>
          <h1 className="font-display text-2xl font-extrabold text-text-primary">
            Invalid QR Code
          </h1>
          <p className="text-base text-text-secondary">
            This code is no longer valid. Ask the barber for the new one.
          </p>
        </GlassCard>
      </OceanShell>
    );
  }

  const isOpen = summary.isOpen && !isClosedOverride;
  const isNameValid = joinQueueSchema.shape.name.safeParse(name).success;

  async function submitJoin() {
    if (!summary || submitLockRef.current) {
      return;
    }

    const parsed = joinQueueSchema.safeParse({
      joinSlug: summary.joinSlug,
      name,
    });
    if (!parsed.success) {
      setFieldError(
        parsed.error.issues[0]?.message ?? "Please enter your name.",
      );
      return;
    }

    submitLockRef.current = true;
    setIsSubmitting(true);
    setFieldError(null);
    setNetworkError(null);

    try {
      const result = await joinQueueAction({
        joinSlug: summary.joinSlug,
        name: parsed.data.name,
      });

      if (!result.ok) {
        if (result.code === "INVALID_INPUT") {
          setFieldError(result.error);
        } else if (result.code === "QUEUE_CLOSED") {
          setIsClosedOverride(true);
        } else if (result.code === "NOT_FOUND") {
          setIsInvalidOverride(true);
        } else {
          setNetworkError(result.error);
        }
        return;
      }

      const existingSaved = getSavedTicketCode(summary.joinSlug);
      if (!(isNewPerson && existingSaved)) {
        saveTicketCode(summary.joinSlug, result.ticketCode);
      }

      router.push(`/t/${result.ticketCode}`);
    } catch {
      setNetworkError(
        "Unable to reach the server. Please check your connection and try again.",
      );
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submitJoin();
  }

  return (
    <OceanShell className="px-0 py-0">
      <header className="ocean-hero-curve relative flex flex-col items-center px-6 pt-8 pb-12 text-center">
        <BarberEmblem />

        {summary.shopName ? (
          <p className="mt-4 text-xs font-semibold tracking-widest text-text-secondary uppercase">
            {summary.shopName}
          </p>
        ) : null}

        <h1 className="font-display mt-2 text-3xl font-extrabold tracking-tight text-text-primary">
          {summary.barberName}&apos;s Queue
        </h1>

        <span
          className={
            isOpen
              ? "mt-3 inline-flex items-center gap-2 rounded-full border border-status-success/40 bg-status-success/15 px-3.5 py-1 text-xs font-semibold text-emerald-200"
              : "mt-3 inline-flex items-center gap-2 rounded-full border border-status-danger/40 bg-status-danger/15 px-3.5 py-1 text-xs font-semibold text-red-200"
          }
        >
          <span
            aria-hidden="true"
            className={
              isOpen
                ? "h-2 w-2 rounded-full bg-status-success"
                : "h-2 w-2 rounded-full bg-status-danger"
            }
          />
          {isOpen ? "Open Now" : "Closed"}
        </span>
      </header>

      <section className="-mt-6 flex flex-1 flex-col gap-4 rounded-t-3xl bg-ocean/95 px-4 pt-6 pb-8">
        {isNewPerson ? (
          <GlassCard className="border-cyan-glow/30 py-3.5 text-center text-sm text-text-secondary">
            Joining another person — your existing ticket stays active.
          </GlassCard>
        ) : null}

        {isCheckingSaved ? (
          <GlassCard className="flex items-center justify-center gap-3 py-8 text-text-secondary">
            <Loader2 aria-hidden="true" className="h-5 w-5 animate-spin" />
            <span>Checking your active ticket...</span>
          </GlassCard>
        ) : (
          <>
            <GlassCard elevated className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
                    <Users aria-hidden="true" className="h-3.5 w-3.5 text-cyan-glow" />
                    <span>People Waiting</span>
                  </div>
                  <p className="font-display text-2xl font-black tabular-nums text-text-primary">
                    {summary.waitingCount} waiting
                  </p>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-text-muted">
                    <Clock aria-hidden="true" className="h-3.5 w-3.5 text-gold" />
                    <span>Estimated Wait</span>
                  </div>
                  <p className="font-display text-xl font-extrabold text-text-primary">
                    {summary.waitingCount === 0 &&
                    summary.estimatedWaitMinutes === 0
                      ? "No wait — you're next"
                      : summary.estimatedWaitLabel}
                  </p>
                </div>
              </div>

              {isOpen && summary.waitingCount === 0 ? (
                <p className="rounded-xl border border-cyan-glow/25 bg-cyan-glow/10 px-3.5 py-2.5 text-sm font-medium text-text-secondary">
                  No one waiting — you&apos;ll be next.
                </p>
              ) : null}
            </GlassCard>

            {!isOpen ? (
              <GlassCard className="space-y-2 text-center">
                <p className="text-base font-medium text-text-primary">
                  This queue isn&apos;t taking customers right now.
                </p>
                <p className="text-sm text-text-muted">
                  Check back with {summary.barberName} when the shop opens.
                </p>
              </GlassCard>
            ) : (
              <GlassCard className="space-y-4">
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="space-y-2">
                    <label
                      htmlFor="customer-name"
                      className="block text-sm font-semibold text-text-secondary"
                    >
                      Your name
                    </label>
                    <input
                      id="customer-name"
                      name="name"
                      type="text"
                      autoComplete="name"
                      maxLength={40}
                      value={name}
                      onChange={(event) => {
                        setName(event.target.value);
                        if (fieldError) setFieldError(null);
                      }}
                      placeholder="e.g. Ravi"
                      aria-invalid={Boolean(fieldError)}
                      className="min-h-12 w-full rounded-full border border-border-glass bg-abyss/70 px-5 text-base text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss"
                    />
                    {fieldError ? (
                      <p role="alert" className="px-2 text-sm text-red-300">
                        {fieldError}
                      </p>
                    ) : null}
                  </div>

                  {networkError ? (
                    <div
                      role="alert"
                      className="flex flex-col gap-3 rounded-2xl border border-status-danger/35 bg-status-danger/10 p-3.5 text-sm text-red-200"
                    >
                      <p>{networkError}</p>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => void submitJoin()}
                        disabled={isSubmitting || !isNameValid}
                      >
                        <RotateCcw aria-hidden="true" className="h-4 w-4" />
                        Retry
                      </Button>
                    </div>
                  ) : null}

                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="w-full"
                    disabled={!isNameValid || isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2
                          aria-hidden="true"
                          className="h-5 w-5 animate-spin"
                        />
                        Joining...
                      </>
                    ) : (
                      "Join Queue"
                    )}
                  </Button>
                </form>
              </GlassCard>
            )}
          </>
        )}
      </section>
    </OceanShell>
  );
}
