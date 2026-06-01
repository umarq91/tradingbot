import type { DashboardState } from "./types";

interface StoreEntry {
  state: DashboardState;
  receivedAt: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __dashboardState: StoreEntry | undefined;
}

export function saveState(state: DashboardState): void {
  globalThis.__dashboardState = { state, receivedAt: Date.now() };
}

export function getState(): StoreEntry | undefined {
  return globalThis.__dashboardState;
}
