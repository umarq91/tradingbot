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
