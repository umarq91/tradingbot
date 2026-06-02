# Trading 101 — Every Jargon Word, Explained From Zero

> For someone who can code but has never traded. No prior knowledge assumed.
> Read top to bottom once. Then keep it open as a dictionary.
>
> Examples use **real numbers from your own dashboard** where possible, so the
> words connect to something you've actually seen.

---

## 0. The one-paragraph mental model

You give money to a **broker**. Through their app (**MetaTrader 5 / MT5**) you
**buy** or **sell** an asset — for you, **gold** (symbol **XAUUSD**). If the
price moves your way, you make money; if it moves against you, you lose money.
A **robot** (**Expert Advisor / EA**) can do this buying and selling for you
automatically. This dashboard *watches* the robot. That's the whole game. The
rest of this doc is just defining the words.

---

## 1. The asset (what you're trading)

### Asset / Instrument / Symbol
The thing you buy or sell. Identified by a short code. Yours is **XAUUSD**.

### XAUUSD
**Gold priced in US dollars.** `XAU` = the scientific code for one ounce of
gold. `USD` = US dollar. So `XAUUSD = 4457.43` means **one ounce of gold costs
$4,457.43** right now. When you see this number move, that's the gold market
moving.

### Spot price / Current price
The price *right now*. Changes every second the market is open.

### Pip / Point
The smallest price step people quote. For gold, traders usually talk in dollars
and cents (e.g. price moved from `4455.80` to `4457.43` = up `$1.63`). Don't
overthink it — it just means "a small unit of price movement."

### Market hours
Gold trades roughly 24 hours a day, 5 days a week (closed weekends). When
"prices are frozen," the market is closed — usually a weekend or a quiet
overnight gap.

---

## 2. The account (your money)

These are the numbers in the top cards of your dashboard. Real values from your
live snapshot in parentheses.

### Balance  *(your value: 100,000)*
Cash you'd have if **every trade were closed right now**. It only changes when a
trade actually closes. Think: bank balance, ignoring bets still in play.

### Floating P/L  ("profit/loss")  *(your value: +13,337.50)*
The combined profit or loss of all your **open** (not-yet-closed) trades.
"Floating" = not locked in. It moves every second with the price. You haven't
actually earned or lost it until you **close** the trade.

### Equity  *(your value: 113,337.50)*
`Balance + Floating P/L`. Your **real net worth in the account this instant.**
`100,000 + 13,337.50 = 113,337.50`. This is the truest "what am I worth" number.

### Margin  *(your value: 93,967.11)*
Money the broker **locks up as a deposit** while your trades are open. Not a
fee — it's frozen, and released when you close the trades. Bigger trades lock
more margin. Your huge 99-lot position is why this number is so large.

### Free Margin  *(your value: 19,370.39)*
`Equity − Margin`. Spare money available to open *new* trades, or to absorb
losses before things get dangerous. `113,337.50 − 93,967.11 = 19,370.39`.

### Margin Level  *(your value: 120.61%)*
`Equity ÷ Margin × 100`, shown as a percent. **Your account's health bar.**
- Very high (1000%+) = lots of breathing room, safe.
- Around 100% = danger zone.
- Around 50% (varies by broker) = **stop-out** (see below): the broker starts
  force-closing your trades.

**Your 120.61% is uncomfortably close to the edge.** A modest move against your
positions could trigger forced closures.

### Leverage
Borrowing power the broker gives you. `1:100` leverage means $1 of your money
can control $100 of gold. **Amplifies both wins and losses.** It's why a tiny
account can open giant positions — and why it can blow up fast. The 99-lot
trade on a 100k account only fits *because* of leverage.

### Margin Call
A warning when your Margin Level falls too low — broker says "add money or
reduce trades." If ignored and it keeps dropping, you hit:

### Stop-out
The broker **automatically closes your trades** to stop you going negative,
because it doesn't want to be left holding your losses. You don't get a vote.
Happens around a specific Margin Level (often ~50%). This is the bad ending you
want safety rails to prevent.

---

## 3. A single trade

### Position
**One open trade**, currently live, profit/loss still moving. Your dashboard
lists these in the "Open Positions" table.

### Trade / History trade
A **closed** position. Its profit/loss is now locked and permanent. Shown in the
"History" table.

### Buy / Long
Bet the price will **go up**. You profit if it rises. Example from your data:
```
buy, 99 lots, opened at 4455.58, price now 4457.43  →  +18,315 profit
```
Price went up after you bought = you win.

### Sell / Short
Bet the price will **go down**. You profit if it falls. (Yes — you can make
money on a falling market.) Example from your data:
```
sell, 97 lots, opened at 4456.91, price now 4457.60  →  -6,693 loss
```
You bet down, price went up = you lose.

### Volume / Lot / Lot size
**How big the trade is.** For gold, `1.00 lot = 100 ounces`.
- `0.05 lot` = 5 ounces — tiny.
- `99 lot` = 9,900 ounces — enormous.

Bigger lot = bigger profit *and* bigger loss for the same price move. This is
the single biggest risk dial. Your bot mixing `0.05` and `99` lot trades is a
red flag — wildly inconsistent sizing.

### Open Price
The price you entered the trade at.

### Current Price
The live price now (for an open trade).

### Close Price
The price the trade was closed at (for a finished trade in history).

### Profit / P/L (per trade)
For a buy: `(current − open) × size`. For a sell: the reverse. Positive = gain,
negative = loss.

### Ticket
A unique ID number for each trade, like an order receipt number. Yours look
like `56884299250`. Used to match a dashboard row to the exact trade in MT5.

### Stop Loss (SL)
A **safety price**. If the market moves against you and hits it, the trade
**auto-closes at a loss** — capping the damage. `SL = 0` means **OFF / no
safety net.** **Every one of your current trades has `SL = 0`.** That's
dangerous: nothing automatically stops a loss from growing.

### Take Profit (TP)
The opposite of SL: a target price where the trade **auto-closes in profit**, so
you lock the gain without watching the screen. `TP = 0` = off.

### Spread
The tiny gap between the buy price and the sell price at any moment. It's a
small built-in cost of every trade (how brokers earn). Usually pennies on gold;
just know it exists.

### Slippage
When you ask to trade at one price but actually get filled at a slightly
different one, because the market moved in the split-second it took. Worse in
fast markets.

---

## 4. The robot (automation)

### Bot / Trading bot
Generic term for software that trades automatically instead of you clicking
buttons.

### Expert Advisor (EA)
The specific name for a trading bot **inside MetaTrader 5**. A program that runs
attached to a chart, can read prices, and can place trades on its own. Your EA
is called "GoldBot EA" in the data.

### MQL5
The programming language EAs are written in. C++-like. It only runs inside
MetaTrader.

### MetaTrader 5 (MT5)
The desktop trading app. Holds your account, connects to the broker, shows
charts, and runs EAs. The actual trading happens here; this web dashboard only
*watches* it.

### Broker
The company that holds your account and routes your trades to the real market
(e.g. OANDA, IC Markets). For testing you use theirs for free via a demo
account.

### Demo account vs Live account
- **Demo** = **fake money, real prices.** Free, zero risk. Use for ALL testing.
- **Live** = **real money.** Only after a strategy is proven for weeks on demo.

**Find out which you're on before doing anything else** — it changes how scared
you should be of the 99-lot/no-SL setup.

### Signal
The bot's current "opinion": `buy`, `sell`, or `none`. Your data shows
`lastSignal: none` = the bot's latest read is "no strong view right now."

### Algo trading
Short for "algorithmic trading" — letting code make the trade decisions. In MT5
there's literally an "Algo Trading" on/off button that must be green for an EA
to place trades.

---

## 5. Strategy & quality words (the "does it actually work" vocabulary)

These are the terms from the "make it trade itself" conversation.

### Strategy
The **rules** the bot follows to decide when to buy/sell. Example rule: "buy
when the short-term average price crosses above the long-term average." Good
code with a bad strategy still loses money.

### Edge
A **real, repeatable reason your strategy makes money** over many trades, beyond
luck. This is the rare, hard, valuable part. Most bots have **no edge** and
slowly lose. The whole point of testing is to find out if you have one.

### Backtest
**Replaying a strategy over historical price data** to see how it *would have*
performed — before risking any money. Cheap way to kill bad ideas and spot
promising ones. Caution: looking good on past data doesn't guarantee the future
(see overfitting).

### Forward test / Paper trading
Running the strategy live on a **demo account** going forward, in real time, with
fake money. The honest test between backtest and real money.

### Overfitting / Curve-fitting
Tuning a strategy so perfectly to past data that it only "works" on that exact
history and falls apart on new data. The classic self-deception in bot trading.
A backtest that looks *too* perfect is a warning, not a victory.

### Drawdown
The drop from a peak in your account value to a later low, usually as a percent.
"Max drawdown 30%" = at the worst point you were down 30% from your high. Tells
you how painful (and survivable) a strategy is to actually run.

### Win rate
Percent of trades that end in profit. **Not** the whole story — a 40% win rate
can be very profitable if wins are big and losses are small, and a 90% win rate
can blow up if the rare losses are huge (which is roughly what your no-SL setup
risks).

### Risk/Reward (R:R)
How much you aim to win versus how much you risk per trade. "1:3" = risking $1 to
try to make $3. Pairs with win rate to decide if a strategy is viable.

### Position sizing
**How you choose lot size per trade** based on risk — e.g. "never risk more than
1% of the account on one trade." Your bot's `0.05` next to `99` lots = no
disciplined sizing, a major problem.

### Equity curve
A chart of your Equity (net worth) over time. Up-and-to-the-right = good. The
single best picture of whether a bot actually works.

### Moving Average (MA)
The average price over the last N periods, sliding forward in time. Smooths out
noise to show the trend. Building block of many simple strategies.

### MA crossover (example starter strategy)
"When a fast (short-term) moving average crosses **above** a slow (long-term)
one → buy. When it crosses **below** → sell." Simple, well-understood, good for
getting the full bot loop working — not necessarily profitable on its own.

### Safety rails / Risk management
The guardrails that stop a bot from blowing up the account: forced stop-losses,
maximum lot caps, max open positions, alerts when margin level drops. **The
first thing to build**, before chasing profit — because your current account has
essentially none.

---

## 6. Dashboard / pipeline words (this project specifically)

### Snapshot
One JSON bundle of "account state right now" the EA sends every ~2 seconds.

### Endpoint / `/api/state`
The web address the EA sends snapshots to, and the browser reads them from.

### `isMock`
A flag on the data. `false` = real data from your MT5 EA. `true` = fake
placeholder data the app invents when no real EA is connected. **Yours is
`false`** = genuinely your account.

### Stale / Disconnected
If no fresh snapshot arrives within a few seconds, the dashboard marks the data
"stale" and shows **Disconnected** — meaning the EA stopped, MT5 closed, or the
network broke.

---

## 7. Fastest path to "not lose money by accident"

If you remember only five things:

1. **Demo first.** Fake money until a strategy is proven for weeks.
2. **Always set a Stop Loss.** `SL = 0` is how accounts die overnight.
3. **Size small and consistently.** No 99-lot bets. Risk ~1% per trade.
4. **Watch Margin Level.** Under ~200% = nervous. Under ~100% = emergency.
5. **Backtest before you trust.** And distrust results that look too perfect.

---

## 8. Quick lookup table

| Term | One-liner |
|------|-----------|
| XAUUSD | Gold priced in US dollars |
| Spot / Current price | The price right now |
| Balance | Cash from closed trades only |
| Floating P/L | Profit/loss of open trades, not yet locked |
| Equity | Balance + Floating P/L = real net worth now |
| Margin | Money the broker freezes while trades are open |
| Free Margin | Equity − Margin; spare room |
| Margin Level | Equity/Margin %; health bar, low = danger |
| Leverage | Borrowed buying power; amplifies win & loss |
| Margin Call | Warning your account is too low |
| Stop-out | Broker force-closes your trades |
| Position | One open trade |
| Buy / Long | Bet price goes up |
| Sell / Short | Bet price goes down |
| Lot / Volume | Trade size; 1 lot = 100 oz gold |
| Open / Close price | Entry / exit price |
| Stop Loss (SL) | Auto-close at a loss to cap damage |
| Take Profit (TP) | Auto-close at a profit target |
| Spread | Tiny built-in cost per trade |
| Slippage | Getting a slightly worse price than asked |
| Ticket | Unique trade ID |
| EA | Expert Advisor — trading bot inside MT5 |
| MQL5 | Language EAs are written in |
| MT5 | MetaTrader 5 — the trading app |
| Broker | Company holding your account |
| Demo / Live | Fake money / real money account |
| Signal | Bot's current buy/sell/none opinion |
| Strategy | The rules the bot trades by |
| Edge | A real reason the strategy makes money |
| Backtest | Replay strategy on past data |
| Forward test | Strategy live on demo, real time |
| Overfitting | Strategy tuned to past, fails on new data |
| Drawdown | Worst drop from a peak |
| Win rate | % of trades that profit |
| Risk/Reward | Amount risked vs targeted per trade |
| Position sizing | Choosing lot size by risk rules |
| Equity curve | Net worth over time chart |
| Moving Average | Smoothed average price; trend tool |
| MA crossover | Simple buy/sell-on-cross starter strategy |
| Safety rails | Guardrails that stop a blow-up |
| Snapshot | One 2-second bundle of account state |
| isMock | true = fake data, false = real MT5 data |
| Stale / Disconnected | No fresh data arriving |
</content>
</invoke>
