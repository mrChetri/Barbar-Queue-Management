"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import type { DashboardTicketItem } from "@/features/dashboard/types/DashboardTypes";
import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";

export interface RemoveTicketDialogProps {
  ticket: DashboardTicketItem | null;
  isServing: boolean;
  isSubmitting: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/** Accessible AlertDialog confirming early removal of a SERVING or WAITING ticket. */
export function RemoveTicketDialog({
  ticket,
  isServing,
  isSubmitting,
  error = null,
  onCancel,
  onConfirm,
}: RemoveTicketDialogProps) {
  return (
    <Modal
      open={Boolean(ticket)}
      onClose={onCancel}
      role="alertdialog"
      labelledBy="remove-ticket-title"
      describedBy="remove-ticket-desc"
      disableDismiss={isSubmitting}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-status-danger/15 text-status-danger">
          <AlertTriangle aria-hidden="true" className="h-5 w-5" />
        </div>
        <div className="space-y-1.5">
          <h2
            id="remove-ticket-title"
            className="font-display text-xl font-extrabold text-text-primary"
          >
            Remove {ticket?.customerName}?
          </h2>
          <p id="remove-ticket-desc" className="text-sm text-text-secondary">
            {isServing
              ? "This will clear your chair without counting toward your average service time."
              : "This will remove them from the waiting line and move everyone behind them up."}
          </p>
        </div>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-status-danger/35 bg-status-danger/15 px-3 py-2 text-sm text-red-200"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          disabled={isSubmitting}
          onClick={onCancel}
          className="min-h-11"
        >
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={isSubmitting}
          onClick={onConfirm}
          className="min-h-11"
        >
          {isSubmitting ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              Removing...
            </>
          ) : (
            "Confirm Remove"
          )}
        </Button>
      </div>
    </Modal>
  );
}
