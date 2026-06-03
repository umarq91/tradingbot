"use client";

import { useEffect, useRef } from "react";

type Tone = "danger" | "success" | "neutral";

const toneStyles: Record<
  Tone,
  { ring: string; icon: string; iconBg: string; confirm: string }
> = {
  danger: {
    ring: "ring-red-500/30",
    icon: "text-red-400",
    iconBg: "bg-red-500/10 ring-red-500/30",
    confirm:
      "bg-red-600 text-white hover:bg-red-500 focus-visible:ring-red-400/60",
  },
  success: {
    ring: "ring-emerald-500/30",
    icon: "text-emerald-400",
    iconBg: "bg-emerald-500/10 ring-emerald-500/30",
    confirm:
      "bg-emerald-600 text-white hover:bg-emerald-500 focus-visible:ring-emerald-400/60",
  },
  neutral: {
    ring: "ring-zinc-600/40",
    icon: "text-zinc-300",
    iconBg: "bg-zinc-700/20 ring-zinc-600/40",
    confirm:
      "bg-zinc-200 text-zinc-900 hover:bg-white focus-visible:ring-zinc-400/60",
  },
};

export type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  /** key/value rows rendered as a summary block (e.g. order details) */
  details?: { label: string; value: React.ReactNode }[];
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: Tone;
  /** disables the confirm button + shows label while async work runs */
  busy?: boolean;
  busyLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  details,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "neutral",
  busy = false,
  busyLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const confirmRef = useRef<HTMLButtonElement>(null);
  const styles = toneStyles[tone];

  // close on Escape; focus the confirm button when it opens
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    document.addEventListener("keydown", onKey);
    const id = requestAnimationFrame(() => confirmRef.current?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      cancelAnimationFrame(id);
    };
  }, [open, busy, onCancel]);

  // lock background scroll while open
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      {/* backdrop */}
      <button
        type="button"
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => !busy && onCancel()}
        className="absolute inset-0 cursor-default bg-black/70 backdrop-blur-sm animate-[fadeIn_120ms_ease-out]"
      />

      {/* card */}
      <div
        className={`relative w-full max-w-md overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 shadow-2xl ring-1 ${styles.ring} animate-[dialogIn_140ms_ease-out]`}
      >
        <div className="flex gap-4 p-5">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ${styles.iconBg}`}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className={`h-5 w-5 ${styles.icon}`}
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 9v4" />
              <path d="M12 17h.01" />
              <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="text-base font-semibold text-zinc-100">{title}</h3>
            {description && (
              <p className="mt-1 text-sm leading-relaxed text-zinc-400">
                {description}
              </p>
            )}

            {details && details.length > 0 && (
              <dl className="mt-3 divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-900/50 text-sm">
                {details.map((d) => (
                  <div
                    key={d.label}
                    className="flex items-center justify-between gap-4 px-3 py-2"
                  >
                    <dt className="text-xs uppercase tracking-wide text-zinc-500">
                      {d.label}
                    </dt>
                    <dd className="truncate font-medium tabular-nums text-zinc-200">
                      {d.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-800 bg-zinc-900/40 px-5 py-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-md px-4 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-800 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition outline-none focus-visible:ring-2 disabled:opacity-60 ${styles.confirm}`}
          >
            {busy && (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4 animate-spin"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="currentColor"
                  strokeWidth="3"
                  className="opacity-25"
                />
                <path
                  d="M21 12a9 9 0 0 0-9-9"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            )}
            {busy ? (busyLabel ?? confirmLabel) : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
