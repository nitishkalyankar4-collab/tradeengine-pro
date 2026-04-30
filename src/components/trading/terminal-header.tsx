'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CandlestickChart, Menu, Settings, TrendingUp, TrendingDown } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SYMBOLS, TIMEFRAMES, safeFetch, fmt } from './helpers';

export function TerminalHeader() {
  const selectedSymbol = useAppStore((s) => s.selectedSymbol);
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol);
  const selectedTimeframe = useAppStore((s) => s.selectedTimeframe);
  const setSelectedTimeframe = useAppStore((s) => s.setSelectedTimeframe);
  const engine = useAppStore((s) => s.engine);
  const setView = useAppStore((s) => s.setView);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);
  const currentPrice = useAppStore((s) => s.currentPrice);
  const priceChange24h = useAppStore((s) => s.priceChange24h);

  // Mini BTC price display - fetch via API for non-BTC symbols
  const [fetchedBtcPrice, setFetchedBtcPrice] = useState<number | null>(null);

  // Derive BTC price: from store when on BTCUSDT, from fetch otherwise
  const displayBtcPrice = selectedSymbol === 'BTCUSDT' ? currentPrice : fetchedBtcPrice;

  // Fetch BTC price - wrapped in effect with interval
  useEffect(() => {
    if (selectedSymbol === 'BTCUSDT') return;
    let cancelled = false;
    let intervalId: ReturnType<typeof setInterval> | undefined;

    const doFetch = async () => {
      try {
        const res = await safeFetch('/api/engine/market-data?symbol=BTCUSDT&timeframe=1m&count=5');
        if (!cancelled && res && res.ok) {
          const data = await res.json();
          if (!cancelled && data.currentPrice) {
            setFetchedBtcPrice(data.currentPrice);
          }
        }
      } catch { /* silent */ }
    };

    doFetch();
    intervalId = setInterval(doFetch, 15000);

    return () => {
      cancelled = true;
      if (intervalId) clearInterval(intervalId);
    };
  }, [selectedSymbol]);

  // Price flash direction derived from price change24h
  const flashDirection = useMemo(() => {
    if (selectedSymbol === 'BTCUSDT' && priceChange24h !== 0) {
      return priceChange24h > 0 ? 'up' as const : 'down' as const;
    }
    return null;
  }, [selectedSymbol, priceChange24h]);

  return (
    <header className="flex items-center gap-2 px-3 py-2 border-b border-border bg-surface shrink-0 overflow-x-auto header-glow-border">
      <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
        <Menu className="size-4" />
      </Button>
      <div className="flex items-center gap-1.5 shrink-0">
        <CandlestickChart className="size-5 text-profit" />
        <span className="font-bold text-sm gradient-text hidden sm:inline">TradeEngine Pro</span>
      </div>
      <Separator orientation="vertical" className="h-5 mx-1 hidden sm:block" />

      {/* Symbol selectors with polished active states */}
      <div className="flex gap-1 shrink-0">
        {SYMBOLS.map((sym) => (
          <button key={sym} onClick={() => setSelectedSymbol(sym)}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all duration-200 ${
              selectedSymbol === sym
                ? 'bg-primary/15 text-primary border border-primary/30 shadow-[0_0_12px_oklch(0.72_0.19_165/15%)]'
                : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover border border-transparent hover:border-oklch(1_0_0/8%)'
            }`}>
            {sym.replace('USDT', '')}
          </button>
        ))}
      </div>

      <Separator orientation="vertical" className="h-5 mx-1 hidden sm:block" />

      {/* Timeframe selectors */}
      <div className="flex gap-0.5 shrink-0">
        {TIMEFRAMES.map((tf) => (
          <button key={tf} onClick={() => setSelectedTimeframe(tf)}
            className={`px-2 py-1 rounded-md text-xs font-medium transition-all duration-200 ${
              selectedTimeframe === tf
                ? 'bg-primary/15 text-primary shadow-[0_0_8px_oklch(0.72_0.19_165/10%)]'
                : 'text-muted-foreground hover:text-foreground interactive-hover'
            }`}>
            {tf}
          </button>
        ))}
      </div>

      <div className="flex-1" />

      {/* Mini BTC/USDT price display */}
      {displayBtcPrice !== null && displayBtcPrice > 0 && (
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-oklch(0.12_0.005_260/80%) border border-oklch(1_0_0/6%) shrink-0">
          <span className="text-[10px] text-muted-foreground font-medium">BTC</span>
          <span className={`text-xs font-bold font-mono mini-btc-price ${
            flashDirection === 'up' ? 'text-profit' :
            flashDirection === 'down' ? 'text-loss' :
            priceChange24h >= 0 ? 'text-profit' : 'text-loss'
          }`}>
            ${displayBtcPrice > 100 ? fmt(displayBtcPrice, 1) : fmt(displayBtcPrice, 3)}
          </span>
          {flashDirection === 'up' && <TrendingUp className="size-3 text-profit" />}
          {flashDirection === 'down' && <TrendingDown className="size-3 text-loss" />}
        </div>
      )}

      {/* Engine status with pulsing green dot */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs">
          <span className="relative flex size-2.5">
            {engine.status === 'RUNNING' && (
              <span className="absolute inset-0 rounded-full bg-profit animate-ping opacity-40" />
            )}
            <span className={`relative rounded-full size-2.5 ${engine.status === 'RUNNING' ? 'bg-profit' : engine.status === 'PAUSED' ? 'bg-warning' : 'bg-loss'}`} />
          </span>
          <span className="hidden sm:inline font-semibold text-muted-foreground">{engine.status}</span>
        </div>
        {engine.latency > 0 && <span className="text-[10px] text-muted-foreground font-mono hidden md:inline">{engine.latency}ms</span>}
      </div>

      <Separator orientation="vertical" className="h-5 mx-1" />
      <Button variant="ghost" size="icon" className="size-8 interactive-hover" onClick={() => setView('settings')}>
        <Settings className="size-4 text-muted-foreground" />
      </Button>
    </header>
  );
}
