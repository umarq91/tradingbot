# Gold Bot Dashboard — Project Guide

> Written for a developer who knows how to code but has never traded.
> Read top to bottom once. Then keep as reference.

---

## 1. What we are actually building

A web dashboard that shows you, in real time, what an automated trading "robot"
is doing inside a desktop trading app called **MetaTrader 5 (MT5)**.

The robot trades **Gold** (ticker symbol `XAUUSD`).

Think of it like this:

```
┌──────────────┐    HTTP POST    ┌───────────────┐    HTTP GET    ┌──────────┐
│  MT5 desktop │  every 2 sec    │  Next.js      │  every 2 sec   │  Browser │
│  + robot     │ ───────────────▶│  web app      │ ◀──────────────│  (you)   │
│  ("EA")      │                  │  (this repo)  │                 └──────────┘
└──────────────┘                  └───────────────┘
```

- MT5 desktop app holds the trading account, connects to a broker, places real
  (or fake / "demo") trades.
- A small program living inside MT5 (the "Expert Advisor", or **EA**) is the
  robot. It sends a snapshot of the account to our web app every 2 seconds.
- Our Next.js web app stores the latest snapshot in memory and shows it on a
  dashboard. **It does not trade. It only displays.**

The dashboard is **read-only** by design. Phase 1 = visualization. No buying,
no selling, no order placement. That keeps risk near zero while we build.

---

## 2. Crash course: trading vocabulary

You need just these terms to understand the dashboard.

### The asset

- **XAUUSD** — symbol for **Gold priced in US Dollars**. `XAU` is the
  chemistry-style code for gold (1 troy ounce). `USD` is what we price it in.
  Example: `XAUUSD = 2380.50` means 1 ounce of gold costs $2,380.50.
- **Spot price** — the current market price of an asset. Changes constantly
  during market hours.

### The account

- **Balance** — money in your account from *closed* trades only. Like a bank
  balance.
- **Floating P/L** (profit / loss) — money you would gain or lose *if* you
  closed all your open trades right now. Constantly moves with price.
- **Equity** — `balance + floatingP/L`. Your real net worth in the account at
  this moment.
- **Margin** — money the broker "locks" as collateral while you have positions
  open. You don't lose it; it's just frozen.
- **Free Margin** — `equity - margin`. How much you can still use to open new
  positions.
- **Margin Level** — `equity / margin * 100`, shown as %. A health indicator.
  Below ~100% means you're close to a **margin call** (broker force-closes
  trades to protect itself). Higher = safer.

### A trade

- **Position** — one open trade (currently live, P/L still moving).
- **Trade / History trade** — a closed position. P/L is locked in.
- **Buy** (a.k.a. "long") — bet price will go up. You profit if it rises.
- **Sell** (a.k.a. "short") — bet price will go down. You profit if it falls.
- **Lot / Volume** — trade size. `1.00 lot` of XAUUSD = 100 ounces of gold.
  `0.10 lot` = 10 ounces. Bigger lot = bigger P/L per price move.
- **Open Price** — the price you entered the trade at.
- **Current Price** — the live market price right now (for open positions).
- **Close Price** — the price the trade was closed at (for history trades).
- **Stop Loss (SL)** — a safety net price. If the market moves against you to
  this price, the trade auto-closes at a loss. Prevents bigger damage.
- **Take Profit (TP)** — opposite of SL. Auto-closes at a profit target.
- **Ticket** — unique numeric ID for each trade. Like an order number.

### The robot

- **Expert Advisor (EA)** — a program written in **MQL5** (MetaTrader's own
  language, very similar to C++) that runs inside the MT5 app. It can read
  prices, place trades, and (for our purposes) send data out over HTTP.
- **Signal** — a hint from the EA's logic about what it currently "thinks":
  `buy`, `sell`, or `none`. We display the last signal as info — we do not act
  on it in the web app.

### Demo vs live accounts

- **Demo account** — fake money, real prices. Free. Use this for ALL testing.
- **Live account** — real money. **Do not touch until Phase 2 is rock solid.**

---

## 3. Why a web dashboard at all?

MT5 has its own UI. So why mirror it on the web?

1. **Remote monitoring.** Check the bot from your phone or another machine
   without RDP-ing into the MT5 box.
2. **Custom views.** Show only what matters; combine multiple metrics; style it.
3. **Future analytics.** Once data flows in, you can log it, chart it, alert on
   it, expose it to other tools.
4. **Decoupling.** MT5 does trading. The web app does observation. Either side
   can fail without breaking the other.

---

## 4. How the system is wired

### 4.1 Data flow (Phase 2, the end-state)

```
MT5 desktop app
   └── XAUUSD chart with EA attached
         └── EA timer fires every 2 seconds
               └── Builds JSON snapshot of account state
                     └── WebRequest() POST to http://<your-server>/api/state
                                                           │
                                                           ▼
                                                  Next.js /api/state route
                                                           │
                                                           ▼
                                                  In-memory store
                                                           │
                              ┌────────────────────────────┘
                              ▼
                       Browser GET /api/state (every 2s)
                              │
                              ▼
                       React re-renders dashboard
```

### 4.2 What we have today (Phase 1)

The MT5 side does not exist yet. Instead:

- `scripts/mock-ea.mjs` is a tiny Node script that pretends to be the EA. It
  POSTs fake-but-realistic data every 2 seconds.
- Until *any* data arrives, the API route returns freshly generated mock data
  too, so the dashboard is never empty.

This means you can develop, demo, and style the whole UI on a laptop with no
broker, no MT5, no real money.

### 4.3 The data contract

The MT5 EA and the web app agree on a single JSON shape. As long as both sides
honor it, they can be swapped independently.

```ts
// lib/types.ts — the contract. Treat as sacred.
interface DashboardState {
  timestamp: string;          // ISO 8601 — when snapshot was taken
  account: Account;           // money summary
  positions: Position[];      // currently open trades
  history: HistoryTrade[];    // recently closed trades
  bot: BotState;              // robot status + last signal
}
```

See `lib/types.ts` for the full definitions.

---

## 5. Repo tour

```
tradingbot/
├── app/                          # Next.js App Router
│   ├── api/state/route.ts        # POST stores, GET returns latest (or mock)
│   ├── layout.tsx                # Dark theme root layout
│   ├── globals.css               # Tailwind v4 + theme tokens
│   └── page.tsx                  # The dashboard page (client component, polls 2s)
│
├── components/                   # UI building blocks
│   ├── TopBar.tsx                # Title + Live/Disconnected pill + bot status
│   ├── AccountSummary.tsx        # Balance / Equity / P/L / Margin Level cards
│   ├── PriceChart.tsx            # TradingView OANDA:XAUUSD embed (real prices)
│   ├── PositionsTable.tsx        # Live open trades table
│   └── HistoryTable.tsx          # Last 20 closed trades
│
├── lib/                          # Pure logic, no UI
│   ├── types.ts                  # Shared TypeScript contract (THE contract)
│   ├── store.ts                  # globalThis in-memory snapshot store
│   ├── mock.ts                   # Generates fake DashboardState for dev
│   └── format.ts                 # Money / number / time formatters
│
├── scripts/
│   └── mock-ea.mjs               # Fake EA — POSTs mock data every 2s
│
├── project.md                    # This file
├── todo.md                       # Step-by-step roadmap
└── package.json                  # next 16, react 19, tailwind 4
```

---

## 6. Key files explained for a trading-noob

### `lib/types.ts`
TypeScript interfaces. **This is the contract** between MT5 and the web app.
If you change a field name here, the MT5 EA (later) must change too. Treat
it like a public API.

### `lib/store.ts`
Holds the most recent snapshot in a global JavaScript variable. No database.
Restarting the Next.js server wipes it (fine for Phase 1; we'll add real
storage later if we need history).

### `lib/mock.ts`
Generates a believable `DashboardState`: 2–4 open positions, ~15 closed
trades, gold price drifting around $2,380, internally consistent math
(`equity = balance + sum(positions.profit)`, etc.). The server uses this as a
fallback when no real data has arrived yet.

### `app/api/state/route.ts`
The HTTP endpoint at `/api/state`.
- `POST` — receives JSON from the EA (or `mock-ea.mjs`), validates shape, saves.
- `GET` — returns the saved snapshot, or fresh mock data if nothing saved yet.
  The response is wrapped with `meta: { isMock, lastUpdated }` so the UI knows
  if it's looking at real or fake data, and how fresh it is.

### `app/page.tsx`
The dashboard. A client component that polls `GET /api/state` every 2 seconds
and re-renders. Calculates "stale" (no data in >6s) and tells `TopBar` to
show **Disconnected**.

### `components/TopBar.tsx`
The status pill is the most important UI element. It tells you whether the
pipeline is healthy:
- **Live** (green) — real data, fresh.
- **Live (mock data)** (green) — fresh, but no real EA connected yet.
- **Disconnected** (red) — nothing received in >6s. EA crashed, MT5 closed,
  network broken, or server unreachable.

### `components/PriceChart.tsx`
Embeds TradingView's free Advanced Chart widget for `OANDA:XAUUSD`. This is
**real live Gold price** straight from TradingView, completely independent of
your MT5 / EA / web app — just an iframe. Useful to eyeball what the bot is
reacting to.

### `scripts/mock-ea.mjs`
Stand-alone Node script. Same data shape as the real EA will produce, just
randomized. Run while developing so the dashboard isn't bored.

---

## 7. Phase 1 vs Phase 2

| | Phase 1 (now)                          | Phase 2 (later)                     |
|-|----------------------------------------|-------------------------------------|
|Data source| `scripts/mock-ea.mjs`               | Real MQL5 Expert Advisor in MT5     |
|Account| none                                   | MT5 demo account                    |
|Money risked| $0                                    | $0 (demo) → maybe real later        |
|Hosting| `localhost:3000`                       | Public URL the EA can POST to       |
|Storage| in-memory (lost on restart)            | optional database for history       |
|Trading| none, ever                             | EA places trades inside MT5         |

**The web app does not change between phases.** Only the data sender does.
That is the whole point of the JSON contract in `lib/types.ts`.

---

## 8. Glossary cheat-sheet

| Term         | One-liner |
|--------------|-----------|
| MT5          | MetaTrader 5 desktop app — where trading happens |
| EA           | Expert Advisor — robot script that runs inside MT5 |
| MQL5         | MT5's scripting language (C++-like) |
| XAUUSD       | Gold priced in US dollars |
| Lot / Volume | Trade size; 1.0 lot = 100 oz of gold |
| Position     | A currently open trade |
| Buy / Sell   | Bet up / bet down |
| SL / TP      | Auto-close at a loss / profit price |
| Balance      | Cash from closed trades |
| Equity       | Balance + floating P/L (real-time net worth) |
| Margin       | Collateral the broker locks during open trades |
| Margin Level | equity/margin %; below ~100% = danger |
| Demo account | Fake money, real prices — use for all testing |
| Broker       | Company holding your account and routing trades (e.g. OANDA) |

---

## 9. What's intentionally NOT in this project

Listing these so you don't accidentally add them:

- ❌ Direct connection to MT5 from Node.js (we use HTTP POST from MT5 instead).
- ❌ Authentication. Single-user, local-first. Add later if exposed publicly.
- ❌ Database. In-memory is fine for live state.
- ❌ Order placement endpoints. Read-only by design.
- ❌ CORS handling. EA is a desktop process, not a browser.
- ❌ Python / MetaTrader5 Python package. Not used. EA does the sending.
