// Trend-following signal engine: EMA(fast) / EMA(slow) crossover, gated by
// an ADX trend-strength filter, with ATR-based stop / target.
//
// LOG ONLY. This produces a hypothetical Signal for the most recently closed
// bar. It never places an order. Edge must be proven on demo before any of
// this is wired to execution.

import { adx, atr, ema } from "./indicators";
import type { Bar, Signal, SignalSide } from "./types";

export interface StrategyConfig {
  emaFast: number;
  emaSlow: number;
  adxPeriod: number;
  adxMin: number; // skip trades when trend is weak (chop)
  atrPeriod: number;
  slAtrMult: number;
  tpAtrMult: number;
}

export const DEFAULT_CONFIG: StrategyConfig = {
  emaFast: 20,
  emaSlow: 50,
  adxPeriod: 14,
  adxMin: 20,
  atrPeriod: 14,
  slAtrMult: 1.5,
  tpAtrMult: 3.0, // 2:1 reward:risk
};

export interface Evaluation {
  side: SignalSide | "none";
  reason: string;
  emaFast: number;
  emaSlow: number;
  adx: number;
  atr: number;
  entry: number;
}

// Evaluate the LAST bar in `bars` (must be a completed bar). Detects an EMA
// cross that happened on that bar, confirmed by ADX.
export function evaluate(
  bars: Bar[],
  cfg: StrategyConfig = DEFAULT_CONFIG,
): Evaluation | null {
  const minBars = Math.max(cfg.emaSlow, cfg.adxPeriod * 2 + 1, cfg.atrPeriod + 1) + 2;
  if (bars.length < minBars) return null;

  const closes = bars.map((b) => b.close);
  const fast = ema(closes, cfg.emaFast);
  const slow = ema(closes, cfg.emaSlow);
  const adxArr = adx(bars, cfg.adxPeriod);
  const atrArr = atr(bars, cfg.atrPeriod);

  const i = bars.length - 1;
  const fNow = fast[i];
  const fPrev = fast[i - 1];
  const sNow = slow[i];
  const sPrev = slow[i - 1];
  const adxNow = adxArr[i];
  const atrNow = atrArr[i];
  const entry = closes[i];

  if (
    !Number.isFinite(fNow) ||
    !Number.isFinite(fPrev) ||
    !Number.isFinite(sNow) ||
    !Number.isFinite(sPrev) ||
    !Number.isFinite(adxNow) ||
    !Number.isFinite(atrNow)
  ) {
    return null;
  }

  const crossUp = fPrev <= sPrev && fNow > sNow;
  const crossDown = fPrev >= sPrev && fNow < sNow;
  const base = {
    emaFast: fNow,
    emaSlow: sNow,
    adx: adxNow,
    atr: atrNow,
    entry,
  };

  if (!crossUp && !crossDown) {
    return { side: "none", reason: "no EMA cross", ...base };
  }
  if (adxNow < cfg.adxMin) {
    return {
      side: "none",
      reason: `cross but ADX ${adxNow.toFixed(1)} < ${cfg.adxMin} (chop)`,
      ...base,
    };
  }

  const side: SignalSide = crossUp ? "buy" : "sell";
  return {
    side,
    reason: `EMA${cfg.emaFast}/${cfg.emaSlow} cross ${crossUp ? "up" : "down"}, ADX ${adxNow.toFixed(1)}`,
    ...base,
  };
}

// Scan the WHOLE bar window and return a Signal for every bar where a
// confirmed EMA cross happened. Used to backfill the log from history so the
// strategy can be judged immediately (a mini backtest), and to keep logging
// new signals as fresh bars arrive. Computes indicators once for the window.
export function scanSignals(
  symbol: string,
  timeframe: string,
  bars: Bar[],
  cfg: StrategyConfig = DEFAULT_CONFIG,
): Signal[] {
  const minIdx = Math.max(cfg.emaSlow, cfg.adxPeriod * 2 + 1, cfg.atrPeriod + 1) + 1;
  if (bars.length <= minIdx) return [];

  const closes = bars.map((b) => b.close);
  const fast = ema(closes, cfg.emaFast);
  const slow = ema(closes, cfg.emaSlow);
  const adxArr = adx(bars, cfg.adxPeriod);
  const atrArr = atr(bars, cfg.atrPeriod);

  const out: Signal[] = [];
  for (let i = minIdx; i < bars.length; i++) {
    const fNow = fast[i];
    const fPrev = fast[i - 1];
    const sNow = slow[i];
    const sPrev = slow[i - 1];
    const adxNow = adxArr[i];
    const atrNow = atrArr[i];
    if (
      !Number.isFinite(fNow) ||
      !Number.isFinite(fPrev) ||
      !Number.isFinite(sNow) ||
      !Number.isFinite(sPrev) ||
      !Number.isFinite(adxNow) ||
      !Number.isFinite(atrNow)
    ) {
      continue;
    }
    const crossUp = fPrev <= sPrev && fNow > sNow;
    const crossDown = fPrev >= sPrev && fNow < sNow;
    if ((!crossUp && !crossDown) || adxNow < cfg.adxMin) continue;

    const side: SignalSide = crossUp ? "buy" : "sell";
    out.push(
      buildSignal(symbol, timeframe, bars[i].time, {
        side,
        reason: `EMA${cfg.emaFast}/${cfg.emaSlow} cross ${crossUp ? "up" : "down"}, ADX ${adxNow.toFixed(1)}`,
        emaFast: fNow,
        emaSlow: sNow,
        adx: adxNow,
        atr: atrNow,
        entry: closes[i],
      }),
    );
  }
  return out;
}

// Build a full Signal (with SL/TP) from a buy/sell evaluation.
export function buildSignal(
  symbol: string,
  timeframe: string,
  barTime: string,
  e: Evaluation & { side: SignalSide },
  cfg: StrategyConfig = DEFAULT_CONFIG,
): Signal {
  const risk = cfg.slAtrMult * e.atr;
  const target = cfg.tpAtrMult * e.atr;
  const dir = e.side === "buy" ? 1 : -1;
  return {
    id: crypto.randomUUID(),
    symbol,
    timeframe,
    time: barTime,
    side: e.side,
    reason: e.reason,
    entry: round(e.entry),
    stopLoss: round(e.entry - dir * risk),
    takeProfit: round(e.entry + dir * target),
    emaFast: round(e.emaFast),
    emaSlow: round(e.emaSlow),
    adx: round(e.adx, 1),
    atr: round(e.atr),
    outcome: "open",
  };
}

function round(v: number, d = 2): number {
  const m = 10 ** d;
  return Math.round(v * m) / m;
}
