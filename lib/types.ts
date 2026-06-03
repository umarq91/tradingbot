export type PositionType = "buy" | "sell";

export interface Account {
  login: number;
  currency: string;
  balance: number;
  equity: number;
  margin: number;
  freeMargin: number;
  marginLevel: number;
  profit: number;
}

export interface Position {
  ticket: number;
  symbol: string;
  type: PositionType;
  volume: number;
  openPrice: number;
  currentPrice: number;
  stopLoss: number;
  takeProfit: number;
  profit: number;
  openTime: string;
}

export interface HistoryTrade {
  ticket: number;
  symbol: string;
  type: PositionType;
  volume: number;
  openPrice: number;
  closePrice: number;
  openTime: string;
  closeTime: string;
  profit: number;
}

export interface BotState {
  status: "running" | "stopped";
  name: string;
  lastSignal: string;
}

export interface DashboardState {
  timestamp: string;
  account: Account;
  positions: Position[];
  history: HistoryTrade[];
  bot: BotState;
}

export interface DashboardMeta {
  isMock: boolean;
  lastUpdated: string;
}

export interface DashboardResponse {
  state: DashboardState;
  meta: DashboardMeta;
}

// --- Order command channel (dashboard -> EA) ---

export type OrderStatus = "pending" | "filled" | "rejected";

export type OrderAction = "open" | "close";

export interface OrderCommand {
  id: string; // unique command id
  action: OrderAction; // "open" = new position, "close" = close existing ticket
  symbol: string; // e.g. "XAUUSD"
  side: PositionType; // "buy" | "sell" (entry side for open; original side for close)
  volume: number; // lots, e.g. 0.01 (0 = close full volume)
  stopLoss: number; // absolute price, 0 = none
  takeProfit: number; // absolute price, 0 = none
  status: OrderStatus;
  createdAt: string; // ISO 8601
  // for close: target MT5 position ticket to close.
  // for open: filled in by the EA with the resulting position ticket.
  ticket?: number;
  // filled in by the EA when it acts on the command:
  resolvedAt?: string;
  error?: string; // broker/EA error message if rejected
}
