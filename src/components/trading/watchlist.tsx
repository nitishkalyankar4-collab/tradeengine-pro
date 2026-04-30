'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Eye } from 'lucide-react';
import { useAppStore, type Candle } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { SYMBOLS, safeFetch } from './helpers';
import { MiniSparkline } from './mini-sparkline';

export function WatchlistPanel({ onSelectSymbol }: { onSelectSymbol: (sym: string) => void }) {
  const selectedSymbol = useAppStore((s) => s.selectedSymbol);
  const [watchData, setWatchData] = useState<Record<string, { price: number; change: number; sparkline: number[] }>>({});
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const fetchWatchlist = async () => {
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
        setWatchData(next);
      } catch { /* silently ignore */ }
    };
    fetchWatchlist();
    const interval = setInterval(fetchWatchlist, 30000);
    return () => { clearInterval(interval); mountedRef.current = false; };
  }, []);

  return (
    <Card className="bg-surface border-border">
      <CardHeader className="p-3 pb-2">
        <CardTitle className="text-xs font-semibold flex items-center gap-2">
          <Eye className="size-3.5" /> Watchlist
        </CardTitle>
      </CardHeader>
      <CardContent className="p-2 pt-0 space-y-1">
        {SYMBOLS.map((sym) => {
          const d = watchData[sym];
          const isSelected = sym === selectedSymbol;
          const up = d ? d.change >= 0 : true;
          return (
            <button
              key={sym}
              onClick={() => onSelectSymbol(sym)}
              className={`watchlist-item w-full flex items-center justify-between rounded-lg px-3 py-2 text-left transition-all ${
                isSelected ? 'bg-primary/10 border border-primary/30' : 'border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <div className="flex flex-col">
                  <span className="text-xs font-bold">{sym.replace('USDT', '')}</span>
                  {d && d.price > 0 ? (
                    <span className="text-[10px] text-muted-foreground font-mono">
                      ${d.price > 100 ? d.price.toLocaleString('en-US', { maximumFractionDigits: 1 }) : d.price.toFixed(3)}
                    </span>
                  ) : (
                    <Skeleton className="h-3 w-14 mt-0.5" />
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {d && d.sparkline.length >= 2 && (
                  <MiniSparkline data={d.sparkline} color={up ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'} />
                )}
                {d ? (
                  <span className={`text-[11px] font-mono font-bold ${up ? 'text-profit' : 'text-loss'}`}>
                    {up ? '+' : ''}{d.change.toFixed(2)}%
                  </span>
                ) : (
                  <Skeleton className="h-3 w-10" />
                )}
              </div>
            </button>
          );
        })}
      </CardContent>
    </Card>
  );
}
