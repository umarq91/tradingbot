import type { Bar, DashboardState, OrderCommand } from "./types";

interface StoreEntry {
  state: DashboardState;
  receivedAt: number;
}

interface BarsEntry {
  symbol: string;
  timeframe: string;
  bars: Bar[];
  receivedAt: number;
}

declare global {
   
  var __dashboardState: StoreEntry | undefined;
   
  var __orderQueue: OrderCommand[] | undefined;
   
  var __bars: BarsEntry | undefined;
   
  var __lastEvaluatedBarTime: string | undefined;
}

// --- Price bars (latest window from the EA) ---

export function saveBars(entry: Omit<BarsEntry, "receivedAt">): void {
  globalThis.__bars = { ...entry, receivedAt: Date.now() };
}

export function getBars(): BarsEntry | undefined {
  return globalThis.__bars;
}

// Track the open time of the most recent bar we already ran the strategy on,
// so each closed bar is evaluated exactly once across polls.
export function getLastEvaluatedBarTime(): string | undefined {
  return globalThis.__lastEvaluatedBarTime;
}

export function setLastEvaluatedBarTime(time: string): void {
  globalThis.__lastEvaluatedBarTime = time;
}

export function saveState(state: DashboardState): void {
  globalThis.__dashboardState = { state, receivedAt: Date.now() };
}

export function getState(): StoreEntry | undefined {
  return globalThis.__dashboardState;
}

// --- Order command queue ---

function queue(): OrderCommand[] {
  if (!globalThis.__orderQueue) globalThis.__orderQueue = [];
  return globalThis.__orderQueue;
}

export function enqueueOrder(cmd: OrderCommand): void {
  queue().push(cmd);
  // keep memory bounded: drop resolved commands older than the last 50
  const q = queue();
  if (q.length > 50) globalThis.__orderQueue = q.slice(-50);
}

export function getPendingOrders(): OrderCommand[] {
  return queue().filter((c) => c.status === "pending");
}

export function listOrders(): OrderCommand[] {
  return [...queue()].reverse(); // newest first
}

export function resolveOrder(
  id: string,
  patch: Pick<OrderCommand, "status" | "ticket" | "error">,
): OrderCommand | undefined {
  const cmd = queue().find((c) => c.id === id);
  if (!cmd) return undefined;
  cmd.status = patch.status;
  cmd.ticket = patch.ticket;
  cmd.error = patch.error;
  cmd.resolvedAt = new Date().toISOString();
  return cmd;
}
