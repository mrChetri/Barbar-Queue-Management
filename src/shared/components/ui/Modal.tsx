"use client";

import { useEffect, useRef, type ReactNode } from "react";

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  role?: "dialog" | "alertdialog";
  labelledBy: string;
  describedBy?: string;
  disableDismiss?: boolean;
  children: ReactNode;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Accessible Midnight Ocean Glass modal shell with Escape, Tab-trap, and focus restoration. */
export function Modal({
  open,
  onClose,
  role = "dialog",
  labelledBy,
  describedBy,
  disableDismiss = false,
  children,
}: ModalProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Focus should move into a newly opened dialog once, not on every render.
  useEffect(() => {
    if (!open) return;

    const previousFocus = document.activeElement as HTMLElement | null;
    const container = containerRef.current;
    const initial = container?.querySelector<HTMLElement>("[data-initial-focus]:not([disabled])")
      ?? container?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
      ?? container;
    initial?.focus();

    return () => {
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !disableDismiss) {
        onClose();
        return;
      }

      if (event.key !== "Tab" || !containerRef.current) return;
      const container = containerRef.current;
      const focusable = Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusable.length === 0) {
        event.preventDefault();
        container.focus();
        return;
      }

      const first = focusable[0]!;
      const last = focusable[focusable.length - 1]!;
      const active = document.activeElement;
      const insideFocusable = focusable.some((element) => element === active);
      if (!insideFocusable || (event.shiftKey && active === first) || (!event.shiftKey && active === last)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, disableDismiss, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-abyss/80 px-4 backdrop-blur-sm"
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          role !== "alertdialog" &&
          !disableDismiss
        ) {
          onClose();
        }
      }}
    >
      <div
        ref={containerRef}
        tabIndex={-1}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        className="glass-card-elevated max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl p-6 shadow-2xl focus-visible:outline-none"
      >
        {children}
      </div>
    </div>
  );
}
