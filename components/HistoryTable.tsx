"use client";

import type { HistoryTrade } from "@/lib/types";
import { formatMoney, formatNumber, formatTime } from "@/lib/format";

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

export function HistoryTable({ history }: { history: HistoryTrade[] }) {
  const rows = [...history]
    .sort((a, b) => b.closeTime.localeCompare(a.closeTime))
    .slice(0, 20);

  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h2 className="text-sm font-medium text-zinc-300">Trade History</h2>
        <span className="text-xs text-zinc-500">last {rows.length}</span>
      </div>

      {rows.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-zinc-500">
          No closed trades yet.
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
                <th className="px-4 py-2 text-right font-medium">Close</th>
                <th className="px-4 py-2 text-right font-medium">Profit</th>
                <th className="px-4 py-2 text-left font-medium">Closed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 text-zinc-200">
              {rows.map((t) => {
                const profitTone =
                  t.profit > 0
                    ? "text-emerald-400"
                    : t.profit < 0
                      ? "text-red-400"
                      : "text-zinc-200";
                return (
                  <tr key={t.ticket} className="hover:bg-zinc-900/40">
                    <td className="px-4 py-2 font-mono text-xs text-zinc-400">
                      {t.ticket}
                    </td>
                    <td className="px-4 py-2">
                      <TypeBadge type={t.type} />
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(t.volume, 2)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(t.openPrice, 2)}
                    </td>
                    <td className="px-4 py-2 text-right tabular-nums">
                      {formatNumber(t.closePrice, 2)}
                    </td>
                    <td
                      className={`px-4 py-2 text-right tabular-nums font-medium ${profitTone}`}
                    >
                      {formatMoney(t.profit)}
                    </td>
                    <td className="px-4 py-2 text-xs text-zinc-400">
                      {formatTime(t.closeTime)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
