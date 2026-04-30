'use client';

import React from 'react';
import { CandlestickChart, Menu, Settings } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SYMBOLS, TIMEFRAMES } from './helpers';

export function TerminalHeader() {
  const selectedSymbol = useAppStore((s) => s.selectedSymbol);
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol);
  const selectedTimeframe = useAppStore((s) => s.selectedTimeframe);
  const setSelectedTimeframe = useAppStore((s) => s.setSelectedTimeframe);
  const engine = useAppStore((s) => s.engine);
  const setView = useAppStore((s) => s.setView);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);

  return (
    <header className="flex items-center gap-2 px-3 py-2 border-b border-border bg-surface shrink-0 overflow-x-auto">
      <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
        <Menu className="size-4" />
      </Button>
      <div className="flex items-center gap-1.5 shrink-0">
        <CandlestickChart className="size-5 text-profit" />
        <span className="font-bold text-sm gradient-text hidden sm:inline">TradeEngine Pro</span>
      </div>
      <Separator orientation="vertical" className="h-5 mx-1 hidden sm:block" />
      <div className="flex gap-1 shrink-0">
        {SYMBOLS.map((sym) => (
          <button key={sym} onClick={() => setSelectedSymbol(sym)}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition-all ${selectedSymbol === sym ? 'bg-primary/15 text-primary border border-primary/30 shadow-[0_0_8px_oklch(0.72_0.19_165/15%)]' : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover border border-transparent'}`}>
            {sym.replace('USDT', '')}
          </button>
        ))}
      </div>
      <Separator orientation="vertical" className="h-5 mx-1 hidden sm:block" />
      <div className="flex gap-0.5 shrink-0">
        {TIMEFRAMES.map((tf) => (
          <button key={tf} onClick={() => setSelectedTimeframe(tf)}
            className={`px-2 py-1 rounded text-xs font-medium transition-all ${selectedTimeframe === tf ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground interactive-hover'}`}>
            {tf}
          </button>
        ))}
      </div>
      <div className="flex-1" />
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs">
          <span className={`size-2 rounded-full ${engine.status === 'RUNNING' ? 'bg-profit status-running' : engine.status === 'PAUSED' ? 'bg-warning' : 'bg-loss'}`} />
          <span className="hidden sm:inline text-muted-foreground">{engine.status}</span>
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
