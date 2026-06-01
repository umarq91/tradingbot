# TODO — Step-by-step Roadmap

> Assumes you know Next.js but **nothing** about trading or MT5.
> Do steps in order. Each phase finishes in a runnable, demo-able state.
> Nothing here costs money. We never touch real funds.

If a term in here is unfamiliar, see `project.md` § 2 (vocabulary) and § 8 (glossary).

---

## Phase 0 — Already done ✅

You don't need to do anything in this phase. Just verify it works.

- [x] Next.js 16 dashboard scaffolded in this repo.
- [x] `/api/state` endpoint: `POST` stores a snapshot, `GET` returns it (or
      generates mock data if nothing has been received).
- [x] Dashboard page polls `/api/state` every 2s and shows a Live /
      Disconnected pill, account summary, open positions table, history table,
      and a TradingView XAUUSD chart.
- [x] `scripts/mock-ea.mjs` — Node script that pretends to be the future MT5
      bot and POSTs fake data every 2s.

### Verify Phase 0

In two terminals:

```bash
# Terminal 1 — the web app
npm run dev

# Terminal 2 — the fake MT5 bot (run after the dashboard is up)
node scripts/mock-ea.mjs
```

Open `http://localhost:3000`. Expect:

1. Before starting the script: pill = **Live (mock data)**.
2. While the script runs: pill = **Live** (no "mock data" label), numbers
   change every 2 seconds.
3. Stop the script (`Ctrl-C`): within ~6s pill flips to **Disconnected**.

If all three behaviours work, the web side is finished. Move to Phase 1.

---

## Phase 1 — Install and set up MetaTrader 5 (no coding, ~15 min)

You are on macOS. MT5 has an **official macOS installer** that bundles Wine
internally — you don't need to install Wine yourself.

### 1.1 Download and install

- [ ] Go to https://www.metatrader5.com/en/download
- [ ] Click the **macOS** download link. Save the `.dmg`.
- [ ] Open the `.dmg`, drag MetaTrader 5 to `/Applications`.
- [ ] First launch will be slow (it sets up its Wine bottle). Wait for it.
- [ ] If macOS blocks the app: System Settings → Privacy & Security → "Open
      Anyway".

### 1.2 Create a free demo account

- [ ] On first launch a dialog asks to open an account. Choose **"Open a demo
      account"**.
- [ ] When asked for a broker / server, pick **MetaQuotes-Demo** (sometimes
      listed as "MetaQuotes Software Corp."). This gives an instant demo
      account with no signup, no email.
- [ ] Fill in any name. Choose:
  - Account type: **Hedge** (multiple positions allowed at once)
  - Deposit: leave at default (e.g. $10,000 of fake money)
  - Leverage: `1:100`
- [ ] MT5 will hand you 3 things on screen. **Copy them to a safe note now**:
  - **Login** (an account number, e.g. `5123456`)
  - **Password**
  - **Server** (e.g. `MetaQuotes-Demo`)
- [ ] If you ever lose the dialog: File menu → "Login to Trade Account" — you
      can re-enter the credentials there.

### 1.3 Open the Gold chart

- [ ] In the **Market Watch** panel (left side; if hidden: Ctrl+M or View
      menu), right-click → **Symbols**.
- [ ] In the dialog, search for `XAUUSD`. Found under **Forex → Metals** (or
      similar; exact folder varies).
- [ ] Select it, click **Show** (or check it), close the dialog.
- [ ] Back in Market Watch, right-click `XAUUSD` → **Chart Window**. You
      should now see a live Gold price chart.

### 1.4 Confirm it's working

- [ ] The price in the top-left of the chart updates every few seconds
      (during weekdays — markets are closed on weekends and prices freeze).
- [ ] Bottom toolbar shows "Connected" with a positive number (ping ms).

End of Phase 1. You have a free demo trading account and a live Gold chart.
Still no code touched here.

---

## Phase 2 — Build the Next.js dashboard ✅ (already done, just here for completeness)

See Phase 0. The dashboard is built. Move on.

---

## Phase 3 — Write the MQL5 Expert Advisor (the new skill)

The EA = a small program that runs inside MT5, attached to the XAUUSD chart.
Its only Phase 1 job: every 2 seconds, gather account data and POST it to
`http://localhost:3000/api/state` in the JSON shape defined in `lib/types.ts`.

It does **not** place any trades.

### 3.1 Open MetaEditor

- [ ] In MT5: Tools menu → **MetaEditor** (or press `F4`). It opens as a
      separate window. This is your IDE for MQL5.

### 3.2 Create a new Expert Advisor

- [ ] In MetaEditor: File → **New** → choose **Expert Advisor (template)**.
- [ ] Name it `GoldBotReporter`. Tick author / other fields freely.
- [ ] Click through "Next" defaults until Finish. A `.mq5` file opens with a
      template containing `OnInit`, `OnDeinit`, `OnTick`.

### 3.3 Add the reporting logic

The full MQL5 source is not in this repo yet — you'll write it next, with
Claude's help. The structure to ask for:

```
- OnInit(): set a 2-second timer with EventSetTimer(2).
- OnTimer(): collect:
    AccountInfoInteger(ACCOUNT_LOGIN)
    AccountInfoString(ACCOUNT_CURRENCY)
    AccountInfoDouble(ACCOUNT_BALANCE)
    AccountInfoDouble(ACCOUNT_EQUITY)
    AccountInfoDouble(ACCOUNT_MARGIN)
    AccountInfoDouble(ACCOUNT_MARGIN_FREE)
    AccountInfoDouble(ACCOUNT_MARGIN_LEVEL)
    AccountInfoDouble(ACCOUNT_PROFIT)
  Loop PositionsTotal() → build positions[] with PositionGet*.
  Loop HistoryDealsTotal() (after HistorySelect(from, to)) → build history[].
  Serialize as JSON matching lib/types.ts.
  WebRequest("POST", "http://localhost:3000/api/state", ... json ...).
- OnDeinit(): EventKillTimer().
```

- [ ] When ready, ask Claude: "Write me the full MQL5 source for the
      GoldBotReporter EA matching the contract in lib/types.ts." Paste it
      into MetaEditor.
- [ ] Press `F7` (Compile). 0 errors required. Warnings are OK.

### 3.npm run dev


- [ ] Back in MT5, **Navigator** panel (Ctrl+N) → **Expert Advisors** → you
      should see `GoldBotReporter`. Don't attach it yet — Phase 4 first.

---

## Phase 4 — Connect MT5 to the dashboard

Two settings + one drag-and-drop.

### 4.1 Whitelist your URL inside MT5

MT5 refuses to make outbound HTTP requests unless the URL is explicitly
allowed.

- [ ] MT5 → Tools → **Options** → **Expert Advisors** tab.
- [ ] Tick **"Allow WebRequest for listed URL"**.
- [ ] In the list, add: `http://localhost:3000`
      (exact match, no trailing slash, no path).
- [ ] Click OK.

### 4.2 Enable algo trading

- [ ] In the MT5 main toolbar, find the **"Algo Trading"** button (looks like
      a play icon). If it's red, click it once so it turns green.

### 4.3 Attach the EA to the Gold chart

- [ ] Make sure the dashboard is running locally (`npm run dev`).
- [ ] In MT5, focus the XAUUSD chart window.
- [ ] In Navigator, drag `GoldBotReporter` onto the chart.
- [ ] In the dialog that pops up:
  - **Common** tab: tick "Allow Algo Trading", tick "Allow WebRequest…".
  - **Inputs** tab: any URL parameter the EA exposes — leave default
    (`http://localhost:3000/api/state`).
- [ ] Click OK.
- [ ] A small smiley face appears in the top-right of the chart = EA is
      running. A frown means it's blocked (re-check 4.1 and 4.2).

### 4.4 Verify the pipeline

- [ ] Open `http://localhost:3000` in the browser.
- [ ] Stop `scripts/mock-ea.mjs` if it's running. Pill should still read
      **Live** (no "mock data" label) — because MT5 is now the data source.
- [ ] Open positions / history tables should now reflect your demo account.
- [ ] Quit MT5 (or click the EA's smiley off): within ~6s pill should flip
      to **Disconnected**.

Phase 1 milestone complete: a real MT5 demo account is feeding a custom
Next.js dashboard, end to end.

---

## Phase 5 — Make a few demo trades to bring the dashboard alive

The reporting EA does not trade. Open trades manually from MT5 so the
dashboard has something interesting to show.

- [ ] In MT5, right-click the XAUUSD chart → **Trading** → **New Order**.
- [ ] Volume: `0.10`. Type: Market execution. Click **Buy** or **Sell**.
- [ ] Within 2 seconds the trade appears in the **Open Positions** table on
      the web dashboard, P/L updating live.
- [ ] In MT5, right-click the position → Close. Within 2 seconds it moves to
      the **Trade History** table on the dashboard.

If both transitions show up smoothly, the contract works.

---

## Phase 6 — Optional next milestones (do NOT do until 1-5 are stable)

Each one is its own little project. Pick when ready.

- [ ] **Persist history.** Right now state is in memory and dies on server
      restart. Add SQLite (`better-sqlite3`) and an `/api/history` endpoint
      that returns long-term P/L curves.
- [ ] **Deploy.** Host the Next.js app on a small VPS (Hetzner / DigitalOcean
      / Fly.io). Update the EA's URL to your public address. Add HTTPS
      (Caddy or Vercel). Update the MT5 WebRequest whitelist to the new
      domain.
- [ ] **Alerts.** Telegram / Discord webhook when:
  - Margin level drops below 200%.
  - A single trade's loss exceeds X.
  - The connection goes Disconnected for > 1 min.
- [ ] **Charts of your own data.** Equity curve over time, win/loss ratio,
      P/L per day. Use Recharts or visx.
- [ ] **Phase 2 — real strategy.** Now (and only now) start adding real
      trading logic to the EA: signals, entries, SL/TP, position sizing.
      Test on demo for weeks before considering live money.
- [ ] **Live account.** Pick a regulated broker (e.g. IC Markets, Pepperstone,
      OANDA), open a small live account, fund only an amount you can afford
      to lose. Run the bot tiny first (`0.01` lots).

---

## Cheatsheet — common gotchas

- **EA frown face on chart.** WebRequest blocked. Re-check Tools → Options →
  Expert Advisors → whitelisted URL matches exactly (`http://localhost:3000`,
  no port mismatch, no `https`).
- **Pill stuck on Disconnected.** Is `npm run dev` actually running? Is
  `Algo Trading` button green in MT5? Is the EA actually attached (smiley
  visible)?
- **Prices frozen.** Markets are closed (weekend / overnight low-liquidity).
  Try during weekday US/London hours.
- **Trade in dashboard but missing in MT5 / vice versa.** Check the EA's JSON
  output: in MetaEditor → press `Ctrl+T` to open Experts log; the EA should
  log each POST attempt. Compare exact JSON to `lib/types.ts`.

---

## Where to ask for help next

When you're ready for the MQL5 EA source, ask Claude:

> "Write the full MQL5 Expert Advisor `GoldBotReporter.mq5` that POSTs
> account state to `http://localhost:3000/api/state` every 2 seconds,
> matching the `DashboardState` shape in `lib/types.ts` exactly."

That's the next concrete code step.
