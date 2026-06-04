"use client";

import { useEffect, useState } from "react";
import type { Signal, SignalStats } from "@/lib/types";
import { formatNumber, formatTime } from "@/lib/format";

const POLL_MS = 5000;

interface BarsResponse {
  symbol: string | null;
  timeframe: string | null;
  lastUpdated: string | null;
  signals: Signal[];
  stats: SignalStats;
}

function SideBadge({ side }: { side: "buy" | "sell" }) {
  const tone =
    side === "buy"
      ? "bg-emerald-500/20 text-emerald-300 ring-emerald-500/40"
      : "bg-red-500/20 text-red-300 ring-red-500/40";
  return (
    <span
      className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold uppercase ring-1 ${tone}`}
    >
      {side}
    </span>
  );
}

function OutcomeBadge({ s }: { s: Signal }) {
  const map: Record<string, string> = {
    win: "bg-emerald-500/20 text-emerald-300 ring-emerald-500/40",
    loss: "bg-red-500/20 text-red-300 ring-red-500/40",
    expired: "bg-amber-500/20 text-amber-300 ring-amber-500/40",
    open: "bg-zinc-500/20 text-zinc-300 ring-zinc-500/40",
  };
  return (
    <span
      className={`inline-flex rounded px-2 py-0.5 text-xs font-semibold uppercase ring-1 ${map[s.outcome]}`}
    >
      {s.outcome}
      {s.rMultiple != null && s.outcome !== "open"
        ? ` ${s.rMultiple > 0 ? "+" : ""}${s.rMultiple.toFixed(2)}R`
        : ""}
    </span>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] uppercase tracking-wide text-zinc-500">{label}</span>
      <span className={`tabular-nums text-base font-semibold ${tone ?? "text-zinc-100"}`}>
        {value}
      </span>
    </div>
  );
}

export function SignalsPanel() {
  const [data, setData] = useState<BarsResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function poll() {
      try {
        const res = await fetch("/api/bars", { cache: "no-store" });
        if (!res.ok) return;
        const json = (await res.json()) as BarsResponse;
        if (!cancelled) setData(json);
      } catch {
        // ignore; panel just shows last good data
      }
    }
    poll();
    const id = setInterval(poll, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, []);

  const stats = data?.stats;
  const signals = data?.signals ?? [];
  // profitFactor is Infinity when there are wins but no losses; JSON serializes
  // that to null, so treat any non-finite value as ∞ once trades have closed.
  const pf =
    stats && stats.closed
      ? Number.isFinite(stats.profitFactor)
        ? formatNumber(stats.profitFactor, 2)
        : "∞"
      : "—";

  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-medium text-zinc-300">Strategy Signals</h2>
          <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
            log only · no auto-trade
          </span>
        </div>
        <span className="text-xs text-zinc-500">
          {data?.symbol ?? "XAUUSD"} {data?.timeframe ?? "M15"} · EMA20/50 + ADX
        </span>
      </div>

      <div className="grid grid-cols-3 gap-4 border-b border-zinc-800 px-4 py-4 sm:grid-cols-6">
        <Stat label="Signals" value={stats ? String(stats.total) : "—"} />
        <Stat label="Closed" value={stats ? String(stats.closed) : "—"} />
        <Stat
          label="Win rate"
          value={stats && stats.closed ? `${(stats.winRate * 100).toFixed(0)}%` : "—"}
        />
        <Stat
          label="Avg R"
          value={stats && stats.closed ? `${stats.avgR > 0 ? "+" : ""}${stats.avgR.toFixed(2)}` : "—"}
          tone={
            stats && stats.closed
              ? stats.avgR > 0
                ? "text-emerald-400"
                : "text-red-400"
              : undefined
          }
        />
        <Stat label="Profit factor" value={pf} />
        <Stat label="Open" value={stats ? String(stats.open) : "—"} />
      </div>

      {signals.length === 0 ? (
        <div className="px-4 py-10 text-center text-sm text-zinc-500">
          No signals logged yet. Waiting for the EA to send M15 bars and for an
          EMA cross in a trending market.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-zinc-900/60 text-xs uppercase tracking-wide text-zinc-500">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Time</th>
                <th className="px-4 py-2 text-left font-medium">Side</th>
                <th className="px-4 py-2 text-right font-medium">Entry</th>
                <th className="px-4 py-2 text-right font-medium">SL</th>
                <th className="px-4 py-2 text-right font-medium">TP</th>
                <th className="px-4 py-2 text-right font-medium">ADX</th>
                <th className="px-4 py-2 text-left font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 text-zinc-200">
              {signals.map((s) => (
                <tr key={s.id} className="hover:bg-zinc-900/40">
                  <td className="px-4 py-2 text-xs text-zinc-400">{formatTime(s.time)}</td>
                  <td className="px-4 py-2">
                    <SideBadge side={s.side} />
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums">
                    {formatNumber(s.entry, 2)}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-red-400/80">
                    {formatNumber(s.stopLoss, 2)}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-emerald-400/80">
                    {formatNumber(s.takeProfit, 2)}
                  </td>
                  <td className="px-4 py-2 text-right tabular-nums text-zinc-400">
                    {formatNumber(s.adx, 1)}
                  </td>
                  <td className="px-4 py-2">
                    <OutcomeBadge s={s} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="border-t border-zinc-800 px-4 py-3 text-[11px] leading-relaxed text-zinc-600">
        Hypothetical signals from EMA20/50 crossover gated by ADX(14)&gt;20, with
        1.5×ATR stop and 3×ATR target. Outcomes simulated against later bars. No
        orders are placed — this measures whether the strategy has an edge before
        any money is risked.
      </p>
    </section>
  );
}
