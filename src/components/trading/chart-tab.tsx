'use client';

import React, { useState, useCallback } from 'react';
import { BarChart3, Zap } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { fmt } from './helpers';
import { CandlestickChartPanel } from './candlestick-chart';
import { OrderBookPanel } from './order-book';
import { WatchlistPanel } from './watchlist';
import { IndicatorGrid } from './indicator-grid';
import { QuickTradeDialog } from './quick-trade';

export function ChartTab() {
  const candles = useAppStore((s) => s.candles);
  const indicators = useAppStore((s) => s.indicators);
  const currentPrice = useAppStore((s) => s.currentPrice);
  const priceChange24h = useAppStore((s) => s.priceChange24h);
  const orderBookBids = useAppStore((s) => s.orderBookBids);
  const orderBookAsks = useAppStore((s) => s.orderBookAsks);
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol);
  const [showEMA, setShowEMA] = useState(true);
  const [showBB, setShowBB] = useState(false);
  const [showVol, setShowVol] = useState(true);
  const [quickTradeOpen, setQuickTradeOpen] = useState(false);

  const handleSelectSymbol = useCallback((sym: string) => {
    setSelectedSymbol(sym);
  }, [setSelectedSymbol]);

  return (
    <div className="relative flex flex-col lg:flex-row gap-3 h-full">
      {/* Chart area */}
      <div className="flex-1 min-w-0 space-y-2">
        {/* Price header */}
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-3">
            <span className={`text-2xl font-bold font-mono ${priceChange24h >= 0 ? 'text-profit' : 'text-loss'}`}>
              {fmt(currentPrice, currentPrice > 100 ? 1 : 3)}
            </span>
            <Badge variant={priceChange24h >= 0 ? 'default' : 'destructive'} className="font-mono text-xs">
              {priceChange24h >= 0 ? '+' : ''}{fmt(priceChange24h)}%
            </Badge>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button onClick={() => setShowEMA(!showEMA)} className={`px-2 py-1 rounded border transition-all interactive-hover ${showEMA ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>EMA</button>
            <button onClick={() => setShowBB(!showBB)} className={`px-2 py-1 rounded border transition-all interactive-hover ${showBB ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>BB</button>
            <button onClick={() => setShowVol(!showVol)} className={`px-2 py-1 rounded border transition-all interactive-hover ${showVol ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>VOL</button>
          </div>
        </div>
        {/* Chart */}
        <Card className="bg-surface border-border">
          <CardContent className="p-2">
            <CandlestickChartPanel candles={candles} indicators={indicators} showEMA={showEMA} showBollinger={showBB} showVolume={showVol} />
          </CardContent>
        </Card>
        {/* Indicators grid */}
        <Card className="bg-surface border-border">
          <CardContent className="p-3">
            <IndicatorGrid indicators={indicators} />
          </CardContent>
        </Card>
      </div>

      {/* Right sidebar: Order Book + Watchlist */}
      <div className="w-full lg:w-72 shrink-0 space-y-3">
        <Card className="bg-surface border-border">
          <CardHeader className="p-3 pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2"><BarChart3 className="size-3.5" /> Order Book</CardTitle>
          </CardHeader>
          <CardContent className="p-2 pt-0">
            <OrderBookPanel bids={orderBookBids} asks={orderBookAsks} currentPrice={currentPrice} />
          </CardContent>
        </Card>
        <WatchlistPanel onSelectSymbol={handleSelectSymbol} />
      </div>

      {/* Quick Trade FAB */}
      <button
        onClick={() => setQuickTradeOpen(true)}
        className="quick-trade-fab fixed bottom-16 right-4 z-20 flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-primary-foreground font-semibold text-sm shadow-lg"
      >
        <Zap className="size-4" />
        <span className="hidden sm:inline">Quick Trade</span>
      </button>
      <QuickTradeDialog open={quickTradeOpen} onOpenChange={setQuickTradeOpen} />
    </div>
  );
}
