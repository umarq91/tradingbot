"use client";

import { useEffect, useRef, useState } from "react";
import { TopBar } from "@/components/TopBar";
import { AccountSummary } from "@/components/AccountSummary";
import { PriceChart } from "@/components/PriceChart";
import { TradePanel } from "@/components/TradePanel";
import { PositionsTable } from "@/components/PositionsTable";
import { HistoryTable } from "@/components/HistoryTable";
import { SignalsPanel } from "@/components/SignalsPanel";
import { DashboardSkeleton } from "@/components/Skeleton";
import type { DashboardResponse, OrderCommand } from "@/lib/types";

const POLL_INTERVAL_MS = 2000;
const STALE_THRESHOLD_MS = 6000;
// drop an optimistic open if the EA hasn't filled it within this window
const PENDING_OPEN_TTL_MS = 20000;

export default function Home() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());
  // queued "open" orders shown as ghost rows until a real position appears
  const [pendingOpens, setPendingOpens] = useState<OrderCommand[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  // drop a pending open once a matching freshly-opened position appears, or
  // after it goes stale (EA likely rejected / never filled it).
  function reconcilePending(positions: DashboardResponse["state"]["positions"]) {
    setPendingOpens((prev) => {
      const next = prev.filter((o) => {
        const age = Date.now() - new Date(o.createdAt).getTime();
        if (age > PENDING_OPEN_TTL_MS) return false;
        const filled = positions.some(
          (p) =>
            p.symbol === o.symbol &&
            p.type === o.side &&
            Math.abs(p.volume - o.volume) < 1e-9 &&
            new Date(p.openTime).getTime() >=
              new Date(o.createdAt).getTime() - 2000,
        );
        return !filled;
      });
      return next.length === prev.length ? prev : next;
    });
  }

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
        if (cancelled) return;
        setData(json);
        reconcilePending(json.state.positions);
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
            <TradePanel
              onQueued={(order) =>
                order.action === "open" &&
                setPendingOpens((prev) => [...prev, order])
              }
            />
            <SignalsPanel />
            <PositionsTable
              positions={data.state.positions}
              pendingOpens={pendingOpens}
              now={now}
            />
            <HistoryTable history={data.state.history} />
          </>
        ) : (
          <DashboardSkeleton />
        )}
      </main>
    </div>
  );
}
