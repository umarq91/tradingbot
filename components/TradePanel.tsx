"use client";

import { useState } from "react";
import type { OrderCommand, PositionType } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { UsdCalculator } from "./UsdCalculator";

const SYMBOL = "XAUUSD";

export function TradePanel({
  onQueued,
}: {
  onQueued?: (order: OrderCommand) => void;
}) {
  const [volume, setVolume] = useState("0.01");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [pending, setPending] = useState<PositionType | null>(null);
  const [last, setLast] = useState<OrderCommand | null>(null);
  const [error, setError] = useState<string | null>(null);
  // side awaiting order confirmation
  const [confirmSide, setConfirmSide] = useState<PositionType | null>(null);

  function request(side: PositionType) {
    const vol = Number(volume);
    if (!Number.isFinite(vol) || vol <= 0) {
      setError("Volume must be a positive number");
      return;
    }
    setError(null);
    setConfirmSide(side);
  }

  async function place(side: PositionType) {
    const vol = Number(volume);
    setPending(side);
    setError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          side,
          volume: vol,
          symbol: SYMBOL,
          stopLoss: stopLoss ? Number(stopLoss) : 0,
          takeProfit: takeProfit ? Number(takeProfit) : 0,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json.error ?? `Request failed (${res.status})`);
        return;
      }
      const order = json.order as OrderCommand;
      setLast(order);
      onQueued?.(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setPending(null);
      setConfirmSide(null);
    }
  }

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h2 className="text-sm font-medium text-zinc-300">Manual Trade</h2>
        <span className="text-xs text-zinc-500">{SYMBOL}</span>
      </div>

      <div className="flex flex-col gap-4 p-4">
        <UsdCalculator
          onApply={({ volume: v, stopLoss: sl, takeProfit: tp }) => {
            setVolume(v.toFixed(2));
            setStopLoss(sl ? sl.toFixed(2) : "");
            setTakeProfit(tp ? tp.toFixed(2) : "");
            setError(null);
          }}
        />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Volume (lots)">
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={volume}
              onChange={(e) => setVolume(e.target.value)}
              className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm tabular-nums text-zinc-100 outline-none focus:border-zinc-500"
            />
          </Field>
          <Field label="Stop Loss (price, optional)">
            <input
              type="number"
              step="0.01"
              value={stopLoss}
              onChange={(e) => setStopLoss(e.target.value)}
              placeholder="0 = none"
              className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm tabular-nums text-zinc-100 outline-none focus:border-zinc-500"
            />
          </Field>
          <Field label="Take Profit (price, optional)">
            <input
              type="number"
              step="0.01"
              value={takeProfit}
              onChange={(e) => setTakeProfit(e.target.value)}
              placeholder="0 = none"
              className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm tabular-nums text-zinc-100 outline-none focus:border-zinc-500"
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => request("buy")}
            className="rounded-md bg-emerald-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {pending === "buy" ? "Sending…" : "BUY"}
          </button>
          <button
            type="button"
            disabled={pending !== null}
            onClick={() => request("sell")}
            className="rounded-md bg-red-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
          >
            {pending === "sell" ? "Sending…" : "SELL"}
          </button>
        </div>

        {error && (
          <p className="text-xs text-red-400">Error: {error}</p>
        )}
        {last && !error && (
          <p className="text-xs text-zinc-400">
            Queued {last.side.toUpperCase()} {last.volume} {last.symbol} —{" "}
            <span className="text-zinc-500">id {last.id.slice(0, 8)}</span>,
            status{" "}
            <span className="text-amber-400">{last.status}</span>. EA will pick
            it up on next poll.
          </p>
        )}
        <p className="text-[11px] leading-relaxed text-zinc-600">
          Orders are queued here and executed by the MT5 EA when it polls. This
          places <span className="text-zinc-400">real orders</span> on whatever
          account MT5 is logged into — verify you are on a demo account.
        </p>
      </div>

      <ConfirmDialog
        open={confirmSide !== null}
        tone={confirmSide === "sell" ? "danger" : "success"}
        title={`Place ${confirmSide?.toUpperCase() ?? ""} order?`}
        description="This queues a real order for the MT5 EA. Verify you are on a demo account."
        details={[
          { label: "Side", value: confirmSide?.toUpperCase() ?? "" },
          { label: "Volume", value: `${Number(volume)} lot` },
          { label: "Symbol", value: SYMBOL },
          { label: "Stop Loss", value: stopLoss ? stopLoss : "None" },
          { label: "Take Profit", value: takeProfit ? takeProfit : "None" },
        ]}
        confirmLabel={`Place ${confirmSide?.toUpperCase() ?? ""}`}
        busy={confirmSide !== null && pending === confirmSide}
        busyLabel="Sending…"
        onConfirm={() => confirmSide && place(confirmSide)}
        onCancel={() => setConfirmSide(null)}
      />
    </section>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs uppercase tracking-wide text-zinc-500">
        {label}
      </span>
      {children}
    </label>
  );
}
