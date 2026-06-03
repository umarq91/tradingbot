"use client";

import { useState } from "react";
import type { OrderCommand, Position } from "@/lib/types";
import { formatMoney, formatNumber, formatTime } from "@/lib/format";
import { ConfirmDialog } from "./ConfirmDialog";
import { Skeleton } from "./Skeleton";

// stop dimming a row this long after a close was queued (EA likely failed)
const CLOSE_TTL_MS = 20000;

function TypeBadge({ type }: { type: "buy" | "sell" }) {
  const tone =
    type === "buy"
      ? "bg-emerald-500/20 text-emerald-300 ring-emerald-500/40"
      : "bg-red-500/20 text-red-300 ring-red-500/40";
  return (
    <span
      className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold uppercase ring-1 ${tone}`}
    >
      {type}
    </span>
  );
}

// optimistic placeholder row for a queued open order the EA hasn't filled yet
function PendingRow({ order }: { order: OrderCommand }) {
  return (
    <tr className="animate-pulse bg-zinc-900/30">
      <td className="px-4 py-2">
        <Skeleton className="h-4 w-14" />
      </td>
      <td className="px-4 py-2">
        <TypeBadge type={order.side} />
      </td>
      <td className="px-4 py-2 text-right tabular-nums text-zinc-300">
        {formatNumber(order.volume, 2)}
      </td>
      <td className="px-4 py-2">
        <Skeleton className="ml-auto h-4 w-12" />
      </td>
      <td className="px-4 py-2">
        <Skeleton className="ml-auto h-4 w-12" />
      </td>
      <td className="px-4 py-2">
        <Skeleton className="ml-auto h-4 w-10" />
      </td>
      <td className="px-4 py-2">
        <Skeleton className="ml-auto h-4 w-10" />
      </td>
      <td className="px-4 py-2">
        <Skeleton className="ml-auto h-4 w-14" />
      </td>
      <td className="px-4 py-2">
        <Skeleton className="h-4 w-16" />
      </td>
      <td className="px-4 py-2 text-right">
        <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold uppercase text-amber-300">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
          Opening
        </span>
      </td>
    </tr>
  );
}

export function PositionsTable({
  positions,
  pendingOpens = [],
  now,
}: {
  positions: Position[];
  pendingOpens?: OrderCommand[];
  /** current time (ms) from the parent's poll tick; drives close-TTL expiry */
  now: number;
}) {
  // ticket whose close request is in-flight -> drives the dialog spinner
  const [submitting, setSubmitting] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // position awaiting close confirmation
  const [confirmTarget, setConfirmTarget] = useState<Position | null>(null);
  // tickets optimistically marked closing -> ticket -> queued-at timestamp.
  // row stays dimmed until it leaves state, or the TTL lapses (EA never closed).
  const [pendingCloses, setPendingCloses] = useState<Map<number, number>>(
    () => new Map(),
  );

  function isClosing(ticket: number) {
    if (submitting === ticket) return true;
    const ts = pendingCloses.get(ticket);
    return ts !== undefined && now - ts < CLOSE_TTL_MS;
  }

  const closingCount = positions.filter((p) => isClosing(p.ticket)).length;

  async function close(p: Position) {
    setSubmitting(p.ticket);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "close",
          ticket: p.ticket,
          symbol: p.symbol,
          side: p.type,
          volume: p.volume,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? `Request failed (${res.status})`);
        return;
      }
      // optimistically dim the row until the EA closes it and pushes new state
      setPendingCloses((prev) => new Map(prev).set(p.ticket, Date.now()));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(null);
      setConfirmTarget(null);
    }
  }

  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h2 className="text-sm font-medium text-zinc-300">Open Positions</h2>
        <span className="text-xs text-zinc-500">
          {positions.length} open
          {pendingOpens.length > 0 && (
            <span className="text-amber-400/80">
              {" "}
              · {pendingOpens.length} opening
            </span>
          )}
          {closingCount > 0 && (
            <span className="text-amber-400/80"> · {closingCount} closing</span>
          )}
        </span>
      </div>

      {error && (
        <p className="border-b border-zinc-800 px-4 py-2 text-xs text-red-400">
          Error: {error}
        </p>
      )}

      {positions.length === 0 && pendingOpens.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-zinc-500">
          No open positions.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900/60 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Ticket</th>
                <th className="px-4 py-2 text-left font-medium">Type</th>
                <th className="px-4 py-2 text-right font-medium">Volume</th>
                <th className="px-4 py-2 text-right font-medium">Open</th>
                <th className="px-4 py-2 text-right font-medium">Current</th>
                <th className="px-4 py-2 text-right font-medium">SL</th>
                <th className="px-4 py-2 text-right font-medium">TP</th>
                <th className="px-4 py-2 text-right font-medium">Profit</th>
                <th className="px-4 py-2 text-left font-medium">Opened</th>
                <th className="px-4 py-2 text-right font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 text-zinc-200">
              {pendingOpens.map((o) => (
                <PendingRow key={o.id} order={o} />
              ))}
              {positions.map((p) => {
                const profitTone =
                  p.profit > 0
                    ? "text-emerald-400"
                    : p.profit < 0
                      ? "text-red-400"
                      : "text-zinc-200";
                const closingRow = isClosing(p.ticket);
                return (
                  <tr
                    key={p.ticket}
                    className={`transition-opacity hover:bg-zinc-900/40 ${
                      closingRow ? "opacity-40" : ""
                    }`}
                  >
                    <td className="px-4 py-2 font-mono text-xs text-zinc-400">
                      {p.ticket}
                    </td>
                    <td className="px-4 py-2">
                      <TypeBadge type={p.type} />
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(p.volume, 2)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(p.openPrice, 2)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(p.currentPrice, 2)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums text-zinc-400">
                      {p.stopLoss === 0 ? "—" : formatNumber(p.stopLoss, 2)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums text-zinc-400">
                      {p.takeProfit === 0 ? "—" : formatNumber(p.takeProfit, 2)}
                    </td>
                    <td
                      className={`px-4 py-2 text-right tabular-nums font-medium ${profitTone}`}
                    >
                      {formatMoney(p.profit)}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-400">
                      {formatTime(p.openTime)}
                    </td>
                    <td className="px-4 py-2 text-right">
                      {closingRow ? (
                        <span className="inline-flex items-center gap-1.5 rounded border border-amber-500/40 bg-amber-500/10 px-3 py-1 text-xs font-semibold uppercase text-amber-300">
                          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-amber-400" />
                          Closing
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmTarget(p)}
                          className="rounded border border-red-500/40 bg-red-500/10 px-3 py-1 text-xs font-semibold uppercase text-red-300 transition hover:bg-red-500/20"
                        >
                          Close
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={confirmTarget !== null}
        tone="danger"
        title="Close position?"
        description="This sends a real close command to MT5 and cannot be undone."
        details={
          confirmTarget
            ? [
                { label: "Ticket", value: `#${confirmTarget.ticket}` },
                {
                  label: "Side",
                  value: confirmTarget.type.toUpperCase(),
                },
                {
                  label: "Volume",
                  value: `${formatNumber(confirmTarget.volume, 2)} ${confirmTarget.symbol}`,
                },
                {
                  label: "Profit",
                  value: formatMoney(confirmTarget.profit),
                },
              ]
            : undefined
        }
        confirmLabel="Close position"
        cancelLabel="Keep open"
        busy={confirmTarget !== null && submitting === confirmTarget.ticket}
        busyLabel="Closing…"
        onConfirm={() => confirmTarget && close(confirmTarget)}
        onCancel={() => setConfirmTarget(null)}
      />
    </section>
  );
}
