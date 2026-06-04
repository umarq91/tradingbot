"use client";

import { useMemo, useState } from "react";
import type { PositionType } from "@/lib/types";

// XAUUSD contract: 1.00 lot = 100 oz of gold.
// So a $1.00 / oz price move = $100 of P/L per lot.
// At the smallest size, 0.01 lot = 1 oz, a $1/oz move = $1 of P/L.
const OZ_PER_LOT = 100;
const MAX_VOLUME = 1.0; // mirror the server-side safety cap
const MIN_VOLUME = 0.01;
const DEFAULT_LEVERAGE = 100; // 1:100, just for the "margin used" hint

type Mode = "fixedLot" | "byRisk";

// floor to 0.01 so rounding never makes you risk MORE than you asked for
function floorToLot(x: number): number {
  return Math.floor(x * 100) / 100;
}

export type CalcResult = {
  volume: number;
  stopLoss: number;
  takeProfit: number;
};

export function UsdCalculator({
  onApply,
}: {
  onApply: (r: CalcResult) => void;
}) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("fixedLot");
  const [side, setSide] = useState<PositionType>("buy");
  const [entry, setEntry] = useState("");

  // fixedLot mode: pick a lot size, set profit/loss in dollars
  const [volume, setVolume] = useState("0.01");
  const [profit, setProfit] = useState(""); // $ profit target
  const [loss, setLoss] = useState(""); // $ loss limit

  // byRisk mode: pick a risk + stop distance, get the lot size
  const [risk, setRisk] = useState(""); // $ you're willing to lose
  const [stopDist, setStopDist] = useState(""); // $/oz move against you = stop
  const [reward, setReward] = useState(""); // $ profit target (optional)

  const calc = useMemo(() => {
    const e = Number(entry);
    if (!Number.isFinite(e) || e <= 0) return null;
    const dir = side === "buy" ? -1 : 1; // SL below entry for buy, above for sell

    if (mode === "fixedLot") {
      const lots = Number(volume);
      const p = Number(profit);
      const l = Number(loss);
      if (!Number.isFinite(lots) || lots < MIN_VOLUME) {
        return { error: `Lot size must be at least ${MIN_VOLUME}.` } as const;
      }
      if (lots > MAX_VOLUME) {
        return { error: `Lot size exceeds the ${MAX_VOLUME} lot safety cap.` } as const;
      }
      const perOz = lots * OZ_PER_LOT; // $ P/L per $1/oz move

      let stopLoss = 0;
      let actualRisk = 0;
      if (Number.isFinite(l) && l > 0) {
        stopLoss = e + dir * (l / perOz);
        actualRisk = l;
      }
      let takeProfit = 0;
      let actualReward = 0;
      if (Number.isFinite(p) && p > 0) {
        takeProfit = e - dir * (p / perOz);
        actualReward = p;
      }
      const rr = actualRisk > 0 && actualReward > 0 ? actualReward / actualRisk : 0;
      const notional = lots * OZ_PER_LOT * e;
      return {
        lots,
        stopLoss,
        takeProfit,
        actualRisk,
        actualReward,
        rr,
        notional,
        margin: notional / DEFAULT_LEVERAGE,
        cappedNote: false,
      } as const;
    }

    // byRisk mode
    const r = Number(risk);
    const sd = Number(stopDist);
    const rw = Number(reward);
    if (!(Number.isFinite(r) && r > 0 && Number.isFinite(sd) && sd > 0)) return null;

    const rawLots = r / (OZ_PER_LOT * sd);
    const lots = floorToLot(rawLots);
    if (lots < MIN_VOLUME) {
      return {
        error: `Too small: even ${MIN_VOLUME} lot risks $${(
          MIN_VOLUME * OZ_PER_LOT * sd
        ).toFixed(2)} at this stop. Raise risk or shrink stop distance.`,
      } as const;
    }
    const capped = Math.min(lots, MAX_VOLUME);
    const actualRisk = capped * OZ_PER_LOT * sd;
    const stopLoss = e + dir * sd;
    let takeProfit = 0;
    let actualReward = 0;
    if (Number.isFinite(rw) && rw > 0) {
      const tpDist = rw / (capped * OZ_PER_LOT);
      takeProfit = e - dir * tpDist;
      actualReward = capped * OZ_PER_LOT * tpDist;
    }
    const rr = actualReward > 0 ? actualReward / actualRisk : 0;
    const notional = capped * OZ_PER_LOT * e;
    return {
      lots: capped,
      stopLoss,
      takeProfit,
      actualRisk,
      actualReward,
      rr,
      notional,
      margin: notional / DEFAULT_LEVERAGE,
      cappedNote: capped < lots,
    } as const;
  }, [mode, entry, side, volume, profit, loss, risk, stopDist, reward]);

  const valid = calc && !("error" in calc);

  return (
    <section className="rounded-lg border border-zinc-800 bg-zinc-950">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="flex items-center gap-2 text-sm font-medium text-zinc-300">
          <span className="text-zinc-500">{open ? "▾" : "▸"}</span>
          USD Calculator
          <span className="text-xs font-normal text-zinc-600">
            think in dollars → get lots, SL, TP
          </span>
        </span>
        <span className="text-xs text-zinc-500">XAUUSD</span>
      </button>

      {open && (
        <div className="flex flex-col gap-4 border-t border-zinc-800 p-4">
          {/* mode toggle */}
          <div className="grid grid-cols-2 gap-2">
            <ModeBtn
              active={mode === "fixedLot"}
              onClick={() => setMode("fixedLot")}
              title="I pick the lot size"
              sub="set $ profit / $ loss → prices"
            />
            <ModeBtn
              active={mode === "byRisk"}
              onClick={() => setMode("byRisk")}
              title="Size it for me"
              sub="set $ risk + stop → lot size"
            />
          </div>

          {/* side toggle */}
          <div className="grid grid-cols-2 gap-2">
            {(["buy", "sell"] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSide(s)}
                className={`rounded-md border px-3 py-2 text-sm font-semibold transition ${
                  side === s
                    ? s === "buy"
                      ? "border-emerald-600 bg-emerald-600/20 text-emerald-300"
                      : "border-red-600 bg-red-600/20 text-red-300"
                    : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500"
                }`}
              >
                {s.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Entry price ($/oz)" hint="gold price now, off the chart">
              <NumInput value={entry} onChange={setEntry} placeholder="2380.00" />
            </Field>

            {mode === "fixedLot" ? (
              <>
                <Field label="Lot size" hint="0.01 = smallest (1 oz)">
                  <NumInput value={volume} onChange={setVolume} placeholder="0.01" />
                </Field>
                <Field label="Take profit at +$" hint="close in profit here">
                  <NumInput value={profit} onChange={setProfit} placeholder="1" />
                </Field>
                <Field label="Cut loss at -$" hint="close at a loss here">
                  <NumInput value={loss} onChange={setLoss} placeholder="1" />
                </Field>
              </>
            ) : (
              <>
                <Field label="Risk ($)" hint="most you'll lose if stop hits">
                  <NumInput value={risk} onChange={setRisk} placeholder="50" />
                </Field>
                <Field
                  label="Stop distance ($/oz)"
                  hint="how far gold moves against you before cutting"
                >
                  <NumInput value={stopDist} onChange={setStopDist} placeholder="5" />
                </Field>
                <Field label="Profit target ($)" hint="optional — sets take profit">
                  <NumInput value={reward} onChange={setReward} placeholder="100" />
                </Field>
              </>
            )}
          </div>

          {calc && "error" in calc && (
            <p className="text-xs text-amber-400">{calc.error}</p>
          )}

          {valid && (
            <div className="rounded-md border border-zinc-800 bg-zinc-900/50 p-3">
              <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
                <Out label="Lot size" value={`${calc.lots.toFixed(2)} lot`} strong />
                <Out
                  label="Stop Loss"
                  value={calc.stopLoss ? calc.stopLoss.toFixed(2) : "—"}
                  tone={calc.stopLoss ? "loss" : undefined}
                />
                <Out
                  label="Take Profit"
                  value={calc.takeProfit ? calc.takeProfit.toFixed(2) : "—"}
                  tone={calc.takeProfit ? "profit" : undefined}
                />
                <Out
                  label="Risk"
                  value={calc.actualRisk ? `-$${calc.actualRisk.toFixed(2)}` : "—"}
                  tone={calc.actualRisk ? "loss" : undefined}
                />
                <Out
                  label="Reward"
                  value={calc.actualReward ? `+$${calc.actualReward.toFixed(2)}` : "—"}
                  tone={calc.actualReward ? "profit" : undefined}
                />
                <Out
                  label="Reward : Risk"
                  value={calc.rr ? `${calc.rr.toFixed(2)} : 1` : "—"}
                />
                <Out label="Position worth" value={`$${calc.notional.toFixed(0)}`} />
                <Out label="Margin used (1:100)" value={`$${calc.margin.toFixed(0)}`} />
              </div>

              {calc.cappedNote && (
                <p className="mt-3 text-[11px] text-amber-400">
                  Capped at {MAX_VOLUME} lot (safety limit). Real risk is lower than
                  requested.
                </p>
              )}

              <button
                type="button"
                onClick={() =>
                  onApply({
                    volume: calc.lots,
                    stopLoss: calc.stopLoss ? Number(calc.stopLoss.toFixed(2)) : 0,
                    takeProfit: calc.takeProfit
                      ? Number(calc.takeProfit.toFixed(2))
                      : 0,
                  })
                }
                className="mt-3 w-full rounded-md bg-zinc-100 px-4 py-2 text-sm font-semibold text-zinc-900 transition hover:bg-white"
              >
                Apply to trade ↑
              </button>
            </div>
          )}

          <p className="text-[11px] leading-relaxed text-zinc-600">
            SL / TP are gold <span className="text-zinc-400">prices</span> (~2380), not
            dollar amounts. At 0.01 lot a $1/oz move = $1 P/L, so +$1 profit = entry +
            1.00. This only fills the fields — you still click BUY / SELL below.
          </p>
        </div>
      )}
    </section>
  );
}

function ModeBtn({
  active,
  onClick,
  title,
  sub,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  sub: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition ${
        active
          ? "border-zinc-400 bg-zinc-800 text-zinc-100"
          : "border-zinc-700 bg-zinc-900 text-zinc-400 hover:border-zinc-500"
      }`}
    >
      <span className="text-sm font-medium">{title}</span>
      <span className="text-[11px] text-zinc-500">{sub}</span>
    </button>
  );
}

function NumInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      type="number"
      inputMode="decimal"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm tabular-nums text-zinc-100 outline-none focus:border-zinc-500"
    />
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-xs uppercase tracking-wide text-zinc-500">{label}</span>
      {children}
      {hint && <span className="text-[11px] text-zinc-600">{hint}</span>}
    </label>
  );
}

function Out({
  label,
  value,
  tone,
  strong,
}: {
  label: string;
  value: string;
  tone?: "profit" | "loss";
  strong?: boolean;
}) {
  const color =
    tone === "profit"
      ? "text-emerald-400"
      : tone === "loss"
        ? "text-red-400"
        : "text-zinc-100";
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] uppercase tracking-wide text-zinc-500">
        {label}
      </span>
      <span
        className={`tabular-nums ${color} ${strong ? "text-base font-semibold" : ""}`}
      >
        {value}
      </span>
    </div>
  );
}
