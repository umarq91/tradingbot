import {
  getBars,
  getLastEvaluatedBarTime,
  saveBars,
  setLastEvaluatedBarTime,
} from "@/lib/store";
import {
  appendSignal,
  computeStats,
  listSignals,
  updateOutcomes,
} from "@/lib/signalLog";
import { buildSignal, evaluate } from "@/lib/strategy";
import type { Bar } from "@/lib/types";

export const dynamic = "force-dynamic";

// POST /api/bars  (from the EA)
//   body: { symbol, timeframe, bars: Bar[] }  -- completed bars, ascending.
//   The server stores them, updates outcomes of prior open signals, and — if
//   a NEW bar has closed since last time — runs the strategy and LOGS any
//   signal. It never enqueues an order. This is signal logging only.
export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = parseBarsPayload(body);
  if (!parsed) {
    return Response.json(
      { ok: false, error: "Invalid bars payload" },
      { status: 400 },
    );
  }
  const { symbol, timeframe, bars } = parsed;

  saveBars({ symbol, timeframe, bars });

  // 1) resolve outcomes of any open signals against the latest bars
  await updateOutcomes(bars);

  // 2) evaluate the latest closed bar exactly once
  const latest = bars[bars.length - 1];
  let signalLogged = false;
  if (latest.time !== getLastEvaluatedBarTime()) {
    const evalResult = evaluate(bars);
    if (evalResult && evalResult.side !== "none") {
      const sig = buildSignal(symbol, timeframe, latest.time, {
        ...evalResult,
        side: evalResult.side,
      });
      await appendSignal(sig);
      signalLogged = true;
    }
    setLastEvaluatedBarTime(latest.time);
  }

  return Response.json({ ok: true, bars: bars.length, signalLogged });
}

// GET /api/bars -> recent bars + signal log + stats (for the dashboard)
export async function GET(): Promise<Response> {
  const entry = getBars();
  const signals = await listSignals();
  return Response.json({
    symbol: entry?.symbol ?? null,
    timeframe: entry?.timeframe ?? null,
    bars: entry ? entry.bars.slice(-200) : [],
    lastUpdated: entry ? new Date(entry.receivedAt).toISOString() : null,
    signals: signals.slice(0, 50),
    stats: computeStats(signals),
  });
}

function parseBarsPayload(
  v: unknown,
): { symbol: string; timeframe: string; bars: Bar[] } | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  if (!Array.isArray(o.bars) || o.bars.length === 0) return null;

  const bars: Bar[] = [];
  for (const raw of o.bars) {
    if (!raw || typeof raw !== "object") return null;
    const b = raw as Record<string, unknown>;
    if (
      typeof b.time !== "string" ||
      typeof b.open !== "number" ||
      typeof b.high !== "number" ||
      typeof b.low !== "number" ||
      typeof b.close !== "number"
    ) {
      return null;
    }
    bars.push({
      time: b.time,
      open: b.open,
      high: b.high,
      low: b.low,
      close: b.close,
      tickVolume: typeof b.tickVolume === "number" ? b.tickVolume : 0,
    });
  }
  // guarantee ascending by time
  bars.sort((a, b) => a.time.localeCompare(b.time));

  return {
    symbol: typeof o.symbol === "string" ? o.symbol : "XAUUSD",
    timeframe: typeof o.timeframe === "string" ? o.timeframe : "M15",
    bars,
  };
}
