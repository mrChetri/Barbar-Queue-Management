"use client";

import {
  AlertTriangle,
  Check,
  Copy,
  Loader2,
  QrCode,
  RefreshCw,
  X,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { Button } from "@/shared/components/ui/Button";
import { Modal } from "@/shared/components/ui/Modal";

export interface QrCodeDialogProps {
  open: boolean;
  joinSlug: string;
  barberName: string;
  isSubmitting: boolean;
  error?: string | null;
  onClose: () => void;
  onRegenerate: () => Promise<boolean>;
}

/** Modal displaying the barber's QR code, copyable join link, and AlertDialog-guarded regeneration. */
export function QrCodeDialog({
  open,
  joinSlug,
  barberName,
  isSubmitting,
  error = null,
  onClose,
  onRegenerate,
}: QrCodeDialogProps) {
  const [isCopied, setIsCopied] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const joinPath = `/q/${joinSlug}`;
  const joinUrl = origin ? `${origin}${joinPath}` : joinPath;

  useEffect(() => {
    if (!open) {
      setIsCopied(false);
      setIsConfirmOpen(false);
    }
  }, [open]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(joinUrl);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  }

  async function handleConfirmRegenerate() {
    const succeeded = await onRegenerate();
    if (succeeded) {
      setIsConfirmOpen(false);
    }
  }

  return (
    <>
      <Modal
        open={open && !isConfirmOpen}
        onClose={onClose}
        labelledBy="qr-dialog-title"
        disableDismiss={isSubmitting}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-cyan-glow/15 text-cyan-glow">
              <QrCode aria-hidden="true" className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="qr-dialog-title"
                className="font-display text-xl font-extrabold text-text-primary"
              >
                {barberName}&apos;s QR Code
              </h2>
              <p className="text-xs text-text-muted">
                Customers scan to join your line
              </p>
            </div>
          </div>

          <button
            type="button"
            aria-label="Close QR code dialog"
            disabled={isSubmitting}
            onClick={onClose}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-text-secondary transition-colors hover:bg-white/10 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-glow focus-visible:ring-offset-2 focus-visible:ring-offset-abyss disabled:opacity-50"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 flex flex-col items-center gap-4">
          <div className="rounded-2xl bg-white p-4 shadow-lg">
            <QRCodeSVG
              value={joinUrl}
              size={200}
              level="M"
              bgColor="#ffffff"
              fgColor="#061420"
            />
          </div>

          <p className="w-full truncate rounded-full border border-border-glass bg-abyss/60 px-4 py-2 text-center text-xs text-text-secondary">
            {joinUrl}
          </p>

          {error ? (
            <p
              role="alert"
              className="w-full rounded-xl border border-status-danger/35 bg-status-danger/15 px-3 py-2 text-center text-sm text-red-200"
            >
              {error}
            </p>
          ) : null}

          <div className="flex w-full flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="primary"
              onClick={() => void handleCopy()}
              className="min-h-12 flex-1"
            >
              {isCopied ? (
                <>
                  <Check aria-hidden="true" className="h-4 w-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy aria-hidden="true" className="h-4 w-4" />
                  Copy Link
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => setIsConfirmOpen(true)}
              className="min-h-12 flex-1"
            >
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
              Regenerate QR
            </Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={open && isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        role="alertdialog"
        labelledBy="regenerate-qr-title"
        describedBy="regenerate-qr-desc"
        disableDismiss={isSubmitting}
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
            <AlertTriangle aria-hidden="true" className="h-5 w-5" />
          </div>
          <div className="space-y-1.5">
            <h2
              id="regenerate-qr-title"
              className="font-display text-xl font-extrabold text-text-primary"
            >
              Regenerate QR Code?
            </h2>
            <p id="regenerate-qr-desc" className="text-sm text-text-secondary">
              Old printed QR posters will stop working immediately. Customers
              already in your queue will keep their existing tickets.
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
            onClick={() => setIsConfirmOpen(false)}
            className="min-h-11"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isSubmitting}
            onClick={() => void handleConfirmRegenerate()}
            className="min-h-11"
          >
            {isSubmitting ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Regenerating...
              </>
            ) : (
              "Confirm Regenerate"
            )}
          </Button>
        </div>
      </Modal>
    </>
  );
}
