"use client";

import type { BotState, DashboardMeta } from "@/lib/types";
import { formatTime } from "@/lib/format";

interface Props {
  meta: DashboardMeta | null;
  bot: BotState | null;
  isStale: boolean;
}

export function TopBar({ meta, bot, isStale }: Props) {
  const live = meta && !isStale;
  const pillLabel = !meta
    ? "Connecting…"
    : isStale
      ? "Disconnected"
      : meta.isMock
        ? "Live (mock data)"
        : "Live";

  const pillTone = !meta
    ? "bg-zinc-700 text-zinc-200"
    : isStale
      ? "bg-red-500/20 text-red-300 ring-1 ring-red-500/40"
      : "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40";

  const botTone =
    bot?.status === "running"
      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
      : "bg-zinc-700/40 text-zinc-300 ring-1 ring-zinc-600";

  return (
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 bg-zinc-950 px-6 py-4">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-md bg-gradient-to-br from-amber-300 to-amber-600 ring-1 ring-amber-300/40" />
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-50">
            Gold Bot Dashboard
          </h1>
          <p className="text-xs text-zinc-500">XAUUSD • MT5 read-only view</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${pillTone}`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              live ? "animate-pulse bg-emerald-400" : "bg-current"
            }`}
          />
          {pillLabel}
        </span>

        {bot && (
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${botTone}`}
          >
            {bot.name} • {bot.status}
          </span>
        )}

        <span className="text-xs text-zinc-500">
          {meta ? `Updated ${formatTime(meta.lastUpdated)}` : "—"}
        </span>
      </div>
    </header>
  );
}
