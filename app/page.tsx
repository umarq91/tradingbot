"use client";

import { useEffect, useRef, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { AccountSummary } from "@/components/AccountSummary";
import { PriceChart } from "@/components/PriceChart";
import { TradePanel } from "@/components/TradePanel";
import { PositionsTable } from "@/components/PositionsTable";
import { HistoryTable } from "@/components/HistoryTable";
import type { DashboardResponse } from "@/lib/types";

const POLL_INTERVAL_MS = 2000;
const STALE_THRESHOLD_MS = 6000;

export default function Home() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function poll() {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch("/api/state", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = (await res.json()) as DashboardResponse;
        if (!cancelled) setData(json);
      } catch {
        // ignore network errors; staleness UI handles disconnection
      }
    }

    poll();
    const id = setInterval(poll, POLL_INTERVAL_MS);
    const tick = setInterval(() => setNow(Date.now()), 1000);
    return () => {
      cancelled = true;
      clearInterval(id);
      clearInterval(tick);
      abortRef.current?.abort();
    };
  }, []);

  const isStale = data
    ? now - new Date(data.meta.lastUpdated).getTime() > STALE_THRESHOLD_MS
    : true;

  return (
    <div className="min-h-screen bg-black text-zinc-100">
      <TopBar
        meta={data?.meta ?? null}
        bot={data?.state.bot ?? null}
        isStale={isStale}
      />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6">
        {data ? (
          <>
            <AccountSummary account={data.state.account} />
            <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen px-4 sm:px-6">
              <PriceChart />
            </div>
            <TradePanel />
            <PositionsTable positions={data.state.positions} />
            <HistoryTable history={data.state.history} />
          </>
        ) : (
          <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-6 py-12 text-center text-sm text-zinc-500">
            Loading dashboard…
          </div>
        )}
      </main>
    </div>
  );
}
