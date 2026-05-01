'use client';

import React, { useState, useCallback } from 'react';
import { BarChart3, Zap, Globe, Gauge, Bitcoin, TrendingUp } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { fmt } from './helpers';
import { CandlestickChartPanel } from './candlestick-chart';
import { OrderBookPanel } from './order-book';
import { WatchlistPanel } from './watchlist';
import { IndicatorGrid } from './indicator-grid';
import { QuickTradeDialog } from './quick-trade';

// Mini Market Overview data (mock data for demo)
const MARKET_OVERVIEW = [
  {
    label: 'Market Cap Dominance',
    value: '52.4%',
    indicator: 'profit' as const,
    icon: <Globe className="size-4" />,
    description: 'Top 10 dominance',
  },
  {
    label: 'Fear & Greed Index',
    value: '67',
    indicator: 'warning' as const,
    icon: <Gauge className="size-4" />,
    description: 'Greed',
  },
  {
    label: 'BTC Dominance',
    value: '54.8%',
    indicator: 'profit' as const,
    icon: <Bitcoin className="size-4" />,
    description: '+1.2% this week',
  },
];

const INDICATOR_COLORS = {
  profit: { dot: 'bg-profit', icon: 'text-profit', border: 'border-oklch(0.72_0.19_165/20%)' },
  warning: { dot: 'bg-warning', icon: 'text-warning', border: 'border-oklch(0.77_0.15_70/20%)' },
  loss: { dot: 'bg-loss', icon: 'text-loss', border: 'border-oklch(0.65_0.22_25/20%)' },
};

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
    <div className="relative flex flex-col lg:flex-row gap-3 h-full overflow-auto">
      {/* Chart area */}
      <div className="flex-1 min-w-0 space-y-2">
        {/* Mini Market Overview Cards */}
        <div className="grid grid-cols-3 gap-2">
          {MARKET_OVERVIEW.map((item) => {
            const colors = INDICATOR_COLORS[item.indicator];
            return (
              <div key={item.label} className={`market-overview-card ${colors.border}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className={colors.icon}>{item.icon}</span>
                  <span className={`size-1.5 rounded-full ${colors.dot}`} />
                </div>
                <div className="text-[10px] text-muted-foreground mb-0.5">{item.label}</div>
                <div className="text-sm font-bold font-mono text-foreground">{item.value}</div>
                <div className="text-[9px] text-muted-foreground mt-0.5">{item.description}</div>
              </div>
            );
          })}
        </div>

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
