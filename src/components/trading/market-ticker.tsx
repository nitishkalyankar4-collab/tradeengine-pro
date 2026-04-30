'use client';

import React, { useState, useEffect, useRef } from 'react';
import { type Candle } from '@/lib/store';
import { SYMBOLS, safeFetch } from './helpers';
import { MiniSparkline } from './mini-sparkline';

export function MarketTickerStrip() {
  const [tickerData, setTickerData] = useState<Record<string, { price: number; change: number; sparkline: number[] }>>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const fetchTicker = async () => {
      try {
        const results = await Promise.allSettled(
          SYMBOLS.map(async (sym) => {
            const res = await safeFetch(`/api/engine/market-data?symbol=${sym}&timeframe=5m&count=20`);
            if (!res || !res.ok) return null;
            const data = await res.json();
            if (!data.candles || data.candles.length === 0) return null;
            const sparkline = data.candles.slice(-12).map((c: Candle) => c.close);
            return { sym, price: data.currentPrice ?? 0, change: data.change24h ?? 0, sparkline };
          })
        );
        if (!mountedRef.current) return;
        const next: Record<string, { price: number; change: number; sparkline: number[] }> = {};
        for (const r of results) {
          if (r.status === 'fulfilled' && r.value) {
            next[r.value.sym] = { price: r.value.price, change: r.value.change, sparkline: r.value.sparkline };
          }
        }
        setTickerData(next);
      } catch { /* silently ignore */ }
    };
    fetchTicker();
    const interval = setInterval(fetchTicker, 30000);
    return () => { clearInterval(interval); mountedRef.current = false; };
  }, []);

  return (
    <div className="flex items-center gap-4 px-3 py-1.5 border-b ticker-glow-border overflow-x-auto shrink-0 text-[11px] font-mono"
      style={{
        background: 'linear-gradient(90deg, oklch(0.1 0.005 260 / 90%) 0%, oklch(0.1 0.01 260 / 85%) 30%, oklch(0.1 0.005 240 / 85%) 70%, oklch(0.1 0.005 260 / 90%) 100%)',
      }}>
      {/* LIVE badge */}
      <span className="live-badge shrink-0">LIVE</span>
      <div className="ticker-separator" />

      {SYMBOLS.map((sym, idx) => {
        const d = tickerData[sym];
        if (!d || d.price <= 0) return (
          <span key={sym} className="flex items-center gap-1.5 text-muted-foreground whitespace-nowrap">
            <span className="font-semibold">{sym.replace('USDT', '')}</span>
            <span className="animate-pulse">...</span>
          </span>
        );
        const up = d.change >= 0;
        return (
          <React.Fragment key={sym}>
            {idx > 0 && <div className="ticker-separator" />}
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span className="font-semibold text-foreground">{sym.replace('USDT', '')}</span>
              <span className="text-foreground">${d.price > 100 ? d.price.toLocaleString('en-US', { maximumFractionDigits: 1 }) : d.price.toFixed(3)}</span>
              {d.sparkline.length >= 2 && (
                <MiniSparkline data={d.sparkline} color={up ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'} />
              )}
              <span className={`flex items-center gap-0.5 font-semibold ${up ? 'text-profit' : 'text-loss'}`}>
                <span className="text-[9px] leading-none">{up ? '▲' : '▼'}</span>
                {up ? '+' : ''}{d.change.toFixed(2)}%
              </span>
            </span>
          </React.Fragment>
        );
      })}
    </div>
  );
}
