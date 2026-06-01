"use client";

import type { Position } from "@/lib/types";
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

export function PositionsTable({ positions }: { positions: Position[] }) {
  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h2 className="text-sm font-medium text-zinc-300">Open Positions</h2>
        <span className="text-xs text-zinc-500">{positions.length} open</span>
      </div>

      {positions.length === 0 ? (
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
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 text-zinc-200">
              {positions.map((p) => {
                const profitTone =
                  p.profit > 0
                    ? "text-emerald-400"
                    : p.profit < 0
                      ? "text-red-400"
                      : "text-zinc-200";
                return (
                  <tr key={p.ticket} className="hover:bg-zinc-900/40">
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
