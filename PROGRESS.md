# Project Progress — Plain English

A running log of what got built, in simple words. No trading jargon left
unexplained. Newest entries on top.

---

## 2026-06-04 — Feature: Strategy Signal Engine (watch-only, no auto-trading)

### The goal
Make the app **decide trades on its own** instead of you clicking BUY/SELL.

### The honest catch (read this first)
You first wanted it to guess the price **5 seconds ahead**. That cannot make
money. Why:

- **Spread** = the small gap between the price you buy at and the price you
  sell at. The broker keeps that gap — it's a toll you pay on every trade.
  In 5 seconds the price barely moves, usually less than the toll. So the
  toll eats you alive.

So we switched to a slower plan: look at **15-minute chunks** of price and
hold trades for hours. Slower trades move enough to beat the toll.

### What I actually built
A system that **writes down every trade it WOULD make — but spends no money.**
Picture a student driver with no car keys yet: it only keeps a notebook.

The rule it uses to "decide", in plain words:

- **EMA (Exponential Moving Average)** = a smoothed average of recent prices.
  It hides the jiggle so you can see the real direction. I use a *fast* one
  (recent ~20 chunks) and a *slow* one (recent ~50 chunks).
- **The signal**: when the fast average **crosses above** the slow average,
  prices are turning up → it notes a **BUY**. Crosses below → **SELL**.
  ("Crossing" = the short-term trend overtaking the long-term trend.)
- **ADX** = a number for **how strong the trend is** (not the direction).
  I only let it act when ADX is above 20 — meaning the market is actually
  moving, not drifting sideways. This skips the boring choppy times where
  this rule normally loses.
- **ATR (Average True Range)** = how much gold typically bounces around right
  now. I use it to set two automatic exit prices:
  - **Stop loss** = the price where it gives up and exits to cap a loss.
  - **Take profit** = the price where it cashes in a win.
  - Set so a win is **twice the size** of a loss. That means it can win less
    than half its trades and still come out ahead.

### What it records
Every imaginary trade and the result:

- **Win** (hit take-profit), **Loss** (hit stop-loss), or **Expired**
  (went nowhere, gave up after ~8 hours).
- A scoreboard: how often it wins, and whether wins outweigh losses.

Saved to a file (`data/signals.json`) so it **survives restarts** — you can
collect weeks of results.

### The moving pieces
- The **chart program (MT5)** now sends price history to your dashboard once
  every 15 minutes.
- Your **dashboard** runs the rule and shows a new panel:
  **"Strategy Signals — log only, no auto-trade."** That's the notebook.

### How to read the scoreboard on that panel
- **Win rate** = % of finished trades that won.
- **Avg R** = average result measured in "risk units". +1 means a typical
  trade made as much as it was willing to lose; negative means it's bleeding.
- **Profit factor** = total winnings ÷ total losses. Above 1.0 = making money,
  below 1.0 = losing money.

**Good signs (maybe a real edge):** win rate ~40%+ AND Avg R positive AND
profit factor above 1.0.
**Anything else:** no edge — do NOT let it trade real money.

### What you do now
Leave it running on the **demo account** (fake money) for a few weeks. Watch
the panel. Only if the scoreboard genuinely shows more winnings than losses do
we move to the next step (letting it place tiny real trades). Not before.

**Nothing trades on its own yet. Nothing can lose money yet.** It only watches
and grades itself.

### Files (for the curious / future me)
- `lib/indicators.ts` — the math (EMA, ATR, ADX).
- `lib/strategy.ts` — the decision rule.
- `lib/signalLog.ts` — saves trades + grades them.
- `app/api/bars/route.ts` — receives prices, runs the rule.
- `components/SignalsPanel.tsx` — the dashboard notebook panel.
- `gold-reporter-bot.code` — the MT5 program; now also sends price history.
- Commit: `83a9165`

---

## 2026-06-04 — Feature: USD Calculator (trade sizing helper)

### What it does
A little calculator on the trade panel that lets you think in **dollars**
instead of confusing gold prices.

- Tell it "I'm willing to risk $50" and how far you'll let the price move
  against you, and it works out the **lot size** for you.
  - **Lot size** = how big the trade is. The smallest, 0.01, means a $1 move
    in gold = about $1 of profit or loss.
- Or tell it a lot size plus your target profit/loss in dollars, and it
  fills in the exit prices.

It only **fills in the boxes** — you still click BUY or SELL yourself.

### Why it matters
Before this, trades could go out with **no safety exits** (no stop loss /
take profit). This makes it easy to always set them, sized to a dollar amount
you're comfortable losing.

### Files
- `components/UsdCalculator.tsx` — the calculator.
- `components/TradePanel.tsx` — wired it in.
- Commit: `117e814`
