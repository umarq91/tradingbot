import type {
  DashboardState,
  HistoryTrade,
  Position,
  PositionType,
} from "./types";

const SYMBOL = "XAUUSD";
const BASE_PRICE = 2380;

let driftPrice = BASE_PRICE;
let ticketSeq = 100000;

function nextTicket(): number {
  ticketSeq += 1;
  return ticketSeq;
}

function rand(min: number, max: number): number {
  return Math.random() * (max - min) + min;
}

function round(value: number, decimals = 2): number {
  const f = Math.pow(10, decimals);
  return Math.round(value * f) / f;
}

function driftCurrentPrice(): number {
  driftPrice += rand(-0.6, 0.6);
  if (driftPrice < BASE_PRICE - 40) driftPrice = BASE_PRICE - 40;
  if (driftPrice > BASE_PRICE + 40) driftPrice = BASE_PRICE + 40;
  return round(driftPrice, 2);
}

function profitFor(
  type: PositionType,
  openPrice: number,
  currentPrice: number,
  volume: number,
): number {
  const direction = type === "buy" ? 1 : -1;
  return round((currentPrice - openPrice) * direction * volume * 100, 2);
}

function makePosition(currentPrice: number): Position {
  const type: PositionType = Math.random() < 0.5 ? "buy" : "sell";
  const volume = round(rand(0.05, 0.5), 2);
  const openPrice = round(currentPrice + rand(-8, 8), 2);
  const stopLoss =
    Math.random() < 0.7
      ? round(type === "buy" ? openPrice - rand(2, 6) : openPrice + rand(2, 6), 2)
      : 0;
  const takeProfit =
    Math.random() < 0.7
      ? round(type === "buy" ? openPrice + rand(3, 10) : openPrice - rand(3, 10), 2)
      : 0;
  const openTime = new Date(
    Date.now() - Math.floor(rand(60_000, 6 * 60 * 60 * 1000)),
  ).toISOString();
  const profit = profitFor(type, openPrice, currentPrice, volume);
  return {
    ticket: nextTicket(),
    symbol: SYMBOL,
    type,
    volume,
    openPrice,
    currentPrice,
    stopLoss,
    takeProfit,
    profit,
    openTime,
  };
}

function makeHistoryTrade(now: number): HistoryTrade {
  const type: PositionType = Math.random() < 0.5 ? "buy" : "sell";
  const volume = round(rand(0.05, 0.5), 2);
  const openPrice = round(BASE_PRICE + rand(-30, 30), 2);
  const closePrice = round(openPrice + rand(-8, 8), 2);
  const openOffset = Math.floor(rand(1, 7) * 24 * 60 * 60 * 1000);
  const closeOffset = openOffset - Math.floor(rand(60_000, 12 * 60 * 60 * 1000));
  return {
    ticket: nextTicket(),
    symbol: SYMBOL,
    type,
    volume,
    openPrice,
    closePrice,
    openTime: new Date(now - openOffset).toISOString(),
    closeTime: new Date(now - Math.max(closeOffset, 0)).toISOString(),
    profit: profitFor(type, openPrice, closePrice, volume),
  };
}

export function generateMockState(): DashboardState {
  const currentPrice = driftCurrentPrice();
  const openCount = Math.floor(rand(2, 5));
  const positions: Position[] = Array.from({ length: openCount }, () =>
    makePosition(currentPrice),
  );

  const historyCount = Math.floor(rand(12, 19));
  const now = Date.now();
  const history: HistoryTrade[] = Array.from({ length: historyCount }, () =>
    makeHistoryTrade(now),
  ).sort((a, b) => b.closeTime.localeCompare(a.closeTime));

  const positionsProfit = round(
    positions.reduce((sum, p) => sum + p.profit, 0),
    2,
  );
  const balance = 10_000;
  const equity = round(balance + positionsProfit, 2);
  const margin = round(
    positions.reduce((sum, p) => sum + p.volume * p.openPrice, 0) / 100,
    2,
  );
  const freeMargin = round(equity - margin, 2);
  const marginLevel = margin > 0 ? round((equity / margin) * 100, 2) : 0;

  return {
    timestamp: new Date(now).toISOString(),
    account: {
      login: 5_123_456,
      currency: "USD",
      balance,
      equity,
      margin,
      freeMargin,
      marginLevel,
      profit: positionsProfit,
    },
    positions,
    history,
    bot: {
      status: "running",
      name: "GoldBot EA",
      lastSignal: ["buy", "sell", "none"][Math.floor(Math.random() * 3)],
    },
  };
}
