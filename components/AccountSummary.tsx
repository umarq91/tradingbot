"use client";

import type { Account } from "@/lib/types";
import { formatMoney, formatPercent } from "@/lib/format";

function Card({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "positive" | "negative";
}) {
  const valueTone =
    tone === "positive"
      ? "text-emerald-400"
      : tone === "negative"
        ? "text-red-400"
        : "text-zinc-50";
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
      <span className="text-xs uppercase tracking-wide text-zinc-500">
        {label}
      </span>
      <span className={`text-2xl font-semibold tabular-nums ${valueTone}`}>
        {value}
      </span>
    </div>
  );
}

export function AccountSummary({ account }: { account: Account }) {
  const profitTone =
    account.profit > 0 ? "positive" : account.profit < 0 ? "negative" : "neutral";

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <Card label="Balance" value={formatMoney(account.balance, account.currency)} />
      <Card label="Equity" value={formatMoney(account.equity, account.currency)} />
      <Card
        label="Floating P/L"
        value={formatMoney(account.profit, account.currency)}
        tone={profitTone}
      />
      <Card
        label="Margin Level"
        value={
          account.marginLevel === 0 ? "—" : formatPercent(account.marginLevel)
        }
      />
    </section>
  );
}
