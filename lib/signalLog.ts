// Persistent signal log. Signals are the whole point of step 1 — they must
// survive server restarts so we can measure the strategy over demo days/weeks.
// Stored as a single JSON array on disk (volume is low: a few signals/day).

import { promises as fs } from "node:fs";
import path from "node:path";
import type { Bar, Signal, SignalStats } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "signals.json");

// Mark a signal "expired" if neither stop nor target is hit within this many
// bars (M15 -> 32 bars = 8h). Keeps stale trades from sitting "open" forever.
const MAX_HOLD_BARS = 32;

declare global {
   
  var __signals: Signal[] | undefined;
   
  var __signalsLoaded: boolean | undefined;
}

async function load(): Promise<Signal[]> {
  if (globalThis.__signalsLoaded && globalThis.__signals) {
    return globalThis.__signals;
  }
  try {
    const raw = await fs.readFile(FILE, "utf8");
    globalThis.__signals = JSON.parse(raw) as Signal[];
  } catch {
    globalThis.__signals = [];
  }
  globalThis.__signalsLoaded = true;
  return globalThis.__signals;
}

async function persist(signals: Signal[]): Promise<void> {
  globalThis.__signals = signals;
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(signals, null, 2), "utf8");
}

export async function appendSignal(sig: Signal): Promise<void> {
  const all = await load();
  all.push(sig);
  await persist(all);
}

export async function listSignals(): Promise<Signal[]> {
  return [...(await load())].reverse(); // newest first
}

// Append many signals, skipping any whose bar (timeframe + time) is already
// logged. Lets us backfill from history and re-send overlapping windows
// without creating duplicates. Returns how many were newly added.
export async function appendSignals(sigs: Signal[]): Promise<number> {
  if (sigs.length === 0) return 0;
  const all = await load();
  const seen = new Set(all.map((s) => `${s.timeframe}|${s.time}`));
  let added = 0;
  for (const sig of sigs) {
    const key = `${sig.timeframe}|${sig.time}`;
    if (seen.has(key)) continue;
    seen.add(key);
    all.push(sig);
    added++;
  }
  if (added > 0) {
    all.sort((a, b) => a.time.localeCompare(b.time));
    await persist(all);
  }
  return added;
}

// Resolve outcomes for any still-open signals using the full bar history.
// Walks bars strictly after each signal's bar; first stop/target touch wins.
// If both stop and target fall inside the same bar, assume the stop hit first
// (conservative). Returns the number of signals updated.
export async function updateOutcomes(bars: Bar[]): Promise<number> {
  const all = await load();
  let changed = 0;

  for (const sig of all) {
    if (sig.outcome !== "open") continue;
    const startIdx = bars.findIndex((b) => b.time > sig.time);
    if (startIdx < 0) continue;

    const risk = Math.abs(sig.entry - sig.stopLoss) || 1e-9;
    let held = 0;
    for (let i = startIdx; i < bars.length; i++) {
      held++;
      const b = bars[i];
      const hitStop =
        sig.side === "buy" ? b.low <= sig.stopLoss : b.high >= sig.stopLoss;
      const hitTarget =
        sig.side === "buy" ? b.high >= sig.takeProfit : b.low <= sig.takeProfit;

      if (hitStop) {
        finalize(sig, "loss", sig.stopLoss, b.time, held, risk);
        changed++;
        break;
      }
      if (hitTarget) {
        finalize(sig, "win", sig.takeProfit, b.time, held, risk);
        changed++;
        break;
      }
      if (held >= MAX_HOLD_BARS) {
        finalize(sig, "expired", b.close, b.time, held, risk);
        changed++;
        break;
      }
    }
  }

  if (changed > 0) await persist(all);
  return changed;
}

function finalize(
  sig: Signal,
  outcome: "win" | "loss" | "expired",
  exitPrice: number,
  exitTime: string,
  barsHeld: number,
  risk: number,
): void {
  const dir = sig.side === "buy" ? 1 : -1;
  sig.outcome = outcome;
  sig.exitPrice = exitPrice;
  sig.exitTime = exitTime;
  sig.barsHeld = barsHeld;
  sig.rMultiple = Math.round((((exitPrice - sig.entry) * dir) / risk) * 100) / 100;
}

export function computeStats(signals: Signal[]): SignalStats {
  const wins = signals.filter((s) => s.outcome === "win");
  const losses = signals.filter((s) => s.outcome === "loss");
  const expired = signals.filter((s) => s.outcome === "expired");
  const open = signals.filter((s) => s.outcome === "open");
  const closed = signals.filter((s) => s.outcome !== "open");

  const rs = closed.map((s) => s.rMultiple ?? 0);
  const grossWin = rs.filter((r) => r > 0).reduce((a, b) => a + b, 0);
  const grossLoss = Math.abs(rs.filter((r) => r < 0).reduce((a, b) => a + b, 0));

  return {
    total: signals.length,
    closed: closed.length,
    wins: wins.length,
    losses: losses.length,
    expired: expired.length,
    open: open.length,
    winRate: closed.length ? wins.length / closed.length : 0,
    avgR: rs.length ? rs.reduce((a, b) => a + b, 0) / rs.length : 0,
    profitFactor: grossLoss === 0 ? (grossWin > 0 ? Infinity : 0) : grossWin / grossLoss,
  };
}
