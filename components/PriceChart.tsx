"use client";

import { useEffect, useRef } from "react";

const TV_SYMBOL = "OANDA:XAUUSD";

export function PriceChart() {
  const containerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    if (mountedRef.current) return;
    if (!containerRef.current) return;
    mountedRef.current = true;

    const script = document.createElement("script");
    script.src =
      "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.async = true;
    script.type = "text/javascript";
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: TV_SYMBOL,
      interval: "15",
      timezone: "Etc/UTC",
      theme: "dark",
      style: "1",
      locale: "en",
      hide_side_toolbar: false,
      allow_symbol_change: false,
      backgroundColor: "rgba(9,9,11,1)",
      gridColor: "rgba(63,63,70,0.4)",
      support_host: "https://www.tradingview.com",
    });
    containerRef.current.appendChild(script);
  }, []);

  return (
    <section className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950">
      <div className="flex items-center justify-between border-b border-zinc-800 px-4 py-3">
        <h2 className="text-sm font-medium text-zinc-300">
          XAUUSD Price (TradingView)
        </h2>
        <span className="text-xs text-zinc-500">{TV_SYMBOL}</span>
      </div>
      <div
        ref={containerRef}
        className="tradingview-widget-container h-[calc(100vh-160px)] min-h-[720px] w-full"
        style={{ height: "calc(100vh - 160px)", minHeight: 720 }}
      >
        <div
          className="tradingview-widget-container__widget"
          style={{ height: "100%", width: "100%" }}
        />
      </div>
    </section>
  );
}
