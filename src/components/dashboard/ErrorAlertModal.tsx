"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

export interface ErrorAlertModalProps {
  open: boolean;
  title?: string;
  message: string;
  onClose: () => void;
}

export function ErrorAlertModal({
  open,
  title = "Error",
  message,
  onClose,
}: ErrorAlertModalProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" || e.key === "Enter") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/25 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="error-modal-title"
      aria-describedby="error-modal-desc"
    >
      <div className="w-full max-w-md rounded-md bg-[#0056b3] px-6 py-7 text-center text-white shadow-2xl">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#e05252]">
          <X className="h-9 w-9 stroke-[2.5] text-[#e05252]" />
        </div>

        <h2
          id="error-modal-title"
          className="mb-2 text-2xl font-semibold tracking-tight text-white"
        >
          {title}
        </h2>

        <p
          id="error-modal-desc"
          className="mx-auto mb-6 max-w-sm whitespace-pre-line text-sm leading-relaxed text-white/95"
        >
          {message}
        </p>

        <button
          type="button"
          autoFocus
          onClick={onClose}
          className="inline-flex h-9 min-w-[64px] items-center justify-center rounded bg-[#2b7cd3] px-4 text-xs font-medium text-white shadow-sm transition hover:bg-[#1e6bc0] focus:outline-none focus:ring-2 focus:ring-white/60"
        >
          OK
        </button>
      </div>
    </div>
  );
}

export default ErrorAlertModal;