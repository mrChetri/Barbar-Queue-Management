"use client";

import { Loader2, UserPlus, X } from "lucide-react";
import { type FormEvent, useEffect, useRef, useState } from "react";
import { addWalkInSchema } from "@/features/dashboard/schemas/DashboardSchemas";
import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";

export interface WalkInDialogProps {
  open: boolean;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (customerName: string) => Promise<string | null>;
}

/** Modal form for barbers to add a phone-less walk-in customer to the back of the line. */
export function WalkInDialog({
  open,
  isSubmitting,
  onClose,
  onSubmit,
}: WalkInDialogProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName("");
      setError(null);
      inputRef.current?.focus();
    }
  }, [open]);

  const parsedPreview = addWalkInSchema.safeParse({ customerName: name });
  const isNameValid = parsedPreview.success;

  async function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = addWalkInSchema.safeParse({ customerName: name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please enter a valid name.");
      return;
    }

    setError(null);
    const submitError = await onSubmit(parsed.data.customerName);
    if (!submitError) {
      setName("");
      onClose();
      return;
    }
    setError(submitError);
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      labelledBy="walkin-dialog-title"
      disableDismiss={isSubmitting}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gold/15 text-gold">
            <UserPlus aria-hidden="true" className="h-5 w-5" />
          </div>
          <h2
            id="walkin-dialog-title"
            className="font-display text-xl font-extrabold text-text-primary"
          >
            Add Walk-in
          </h2>
        </div>

        <button
          type="button"
          aria-label="Close walk-in dialog"
          disabled={isSubmitting}
          onClick={onClose}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-white/10 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss disabled:opacity-50"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>
      </div>

      <form onSubmit={(event) => void handleFormSubmit(event)} className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <label
            htmlFor="walkin-customer-name"
            className="block text-sm font-semibold text-text-secondary"
          >
            Customer Name
          </label>
          <input
            ref={inputRef}
            id="walkin-customer-name"
            name="customerName"
            type="text"
            autoFocus
            maxLength={40}
            value={name}
            disabled={isSubmitting}
            onChange={(event) => {
              const nextValue = event.target.value;
              setName(nextValue);
              if (error) {
                const check = addWalkInSchema.safeParse({ customerName: nextValue });
                setError(check.success ? null : (check.error.issues[0]?.message ?? null));
              }
            }}
            placeholder="e.g. Jordan"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? "walkin-name-error" : undefined}
            className="min-h-12 w-full rounded-full border border-border-glass bg-abyss/60 px-4 text-base text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss disabled:opacity-50"
          />
          {error ? (
            <p id="walkin-name-error" role="alert" className="text-sm text-red-300">
              {error}
            </p>
          ) : (
            <p className="text-xs text-text-muted">1–40 characters</p>
          )}
        </div>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-11"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!isNameValid || isSubmitting}
            className="min-h-12"
          >
            {isSubmitting ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Adding...
              </>
            ) : (
              "Add to Back of Line"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
