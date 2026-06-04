// Pure technical-indicator math. No I/O, no state.
// All functions return arrays aligned 1:1 with the input bars/values;
// warmup positions that can't be computed yet are NaN.

import type { Bar } from "./types";

// Exponential moving average. Seeded with the SMA of the first `period`
// values (standard convention), NaN before that.
export function ema(values: number[], period: number): number[] {
  const out = new Array<number>(values.length).fill(NaN);
  if (period <= 0 || values.length < period) return out;

  const k = 2 / (period + 1);
  let seed = 0;
  for (let i = 0; i < period; i++) seed += values[i];
  let prev = seed / period;
  out[period - 1] = prev;

  for (let i = period; i < values.length; i++) {
    prev = values[i] * k + prev * (1 - k);
    out[i] = prev;
  }
  return out;
}

function trueRanges(bars: Bar[]): number[] {
  const tr = new Array<number>(bars.length).fill(NaN);
  for (let i = 0; i < bars.length; i++) {
    if (i === 0) {
      tr[i] = bars[i].high - bars[i].low;
      continue;
    }
    const prevClose = bars[i - 1].close;
    tr[i] = Math.max(
      bars[i].high - bars[i].low,
      Math.abs(bars[i].high - prevClose),
      Math.abs(bars[i].low - prevClose),
    );
  }
  return tr;
}

// Wilder's smoothing of a series over `period` (used by ATR/ADX). Seeded
// with a simple sum of the first `period` valid values starting at `start`.
function wilderSmooth(values: number[], period: number, start: number): number[] {
  const out = new Array<number>(values.length).fill(NaN);
  if (values.length < start + period) return out;
  let sum = 0;
  for (let i = start; i < start + period; i++) sum += values[i];
  out[start + period - 1] = sum;
  for (let i = start + period; i < values.length; i++) {
    out[i] = out[i - 1] - out[i - 1] / period + values[i];
  }
  return out;
}

// Average True Range (Wilder).
export function atr(bars: Bar[], period: number): number[] {
  const out = new Array<number>(bars.length).fill(NaN);
  if (bars.length < period + 1) return out;
  const tr = trueRanges(bars);

  // seed with average of TR[1..period]
  let sum = 0;
  for (let i = 1; i <= period; i++) sum += tr[i];
  out[period] = sum / period;
  for (let i = period + 1; i < bars.length; i++) {
    out[i] = (out[i - 1] * (period - 1) + tr[i]) / period;
  }
  return out;
}

// Average Directional Index (Wilder). Measures trend strength (not
// direction). > ~20-25 = trending, below = chop.
export function adx(bars: Bar[], period: number): number[] {
  const n = bars.length;
  const out = new Array<number>(n).fill(NaN);
  if (n < period * 2 + 1) return out;

  const tr = trueRanges(bars);
  const plusDM = new Array<number>(n).fill(0);
  const minusDM = new Array<number>(n).fill(0);
  for (let i = 1; i < n; i++) {
    const up = bars[i].high - bars[i - 1].high;
    const down = bars[i - 1].low - bars[i].low;
    plusDM[i] = up > down && up > 0 ? up : 0;
    minusDM[i] = down > up && down > 0 ? down : 0;
  }

  // smooth TR/+DM/-DM starting at index 1 (first real DM)
  const smTR = wilderSmooth(tr, period, 1);
  const smPlus = wilderSmooth(plusDM, period, 1);
  const smMinus = wilderSmooth(minusDM, period, 1);

  const dx = new Array<number>(n).fill(NaN);
  for (let i = 0; i < n; i++) {
    if (!Number.isFinite(smTR[i]) || smTR[i] === 0) continue;
    const plusDI = (100 * smPlus[i]) / smTR[i];
    const minusDI = (100 * smMinus[i]) / smTR[i];
    const denom = plusDI + minusDI;
    dx[i] = denom === 0 ? 0 : (100 * Math.abs(plusDI - minusDI)) / denom;
  }

  // ADX = Wilder average of DX. First valid DX is at index (period) since
  // smoothing started at 1; average the next `period` DX values.
  const firstDx = period; // index where smTR first valid
  if (n < firstDx + period) return out;
  let sum = 0;
  for (let i = firstDx; i < firstDx + period; i++) sum += dx[i];
  out[firstDx + period - 1] = sum / period;
  for (let i = firstDx + period; i < n; i++) {
    out[i] = (out[i - 1] * (period - 1) + dx[i]) / period;
  }
  return out;
}
