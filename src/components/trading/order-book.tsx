'use client';

import React from 'react';
import { type OrderBookLevel } from '@/lib/store';
import { fmt } from './helpers';

export function OrderBookPanel({ bids, asks, currentPrice }: { bids: OrderBookLevel[]; asks: OrderBookLevel[]; currentPrice: number }) {
  const maxTotal = Math.max(
    bids.reduce((m, b) => Math.max(m, b.total), 0),
    asks.reduce((m, a) => Math.max(m, a.total), 0),
    1,
  );

  return (
    <div className="text-xs font-mono space-y-0.5 order-book-depth rounded-lg p-2">
      <div className="flex justify-between text-[10px] text-muted-foreground px-2 py-1 border-b border-border mb-1">
        <span>Price</span><span>Amount</span><span>Total</span>
      </div>
      {/* Asks (reversed) */}
      <div className="space-y-px">
        {asks.slice().reverse().slice(0, 10).map((a, i) => (
          <div key={i} className="flex items-center relative px-2 py-0.5 rounded-sm hover:bg-white/5 transition-colors">
            <div className="absolute right-0 top-0 bottom-0 bg-loss/10 rounded-sm" style={{ width: `${(a.total / maxTotal) * 100}%` }} />
            <span className="flex-1 text-loss relative z-10">{fmt(a.price, a.price > 100 ? 1 : 3)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(a.amount, 4)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(a.total, 2)}</span>
          </div>
        ))}
      </div>
      {/* Spread */}
      <div className="flex items-center justify-center gap-2 py-1.5 border-y border-border my-1">
        <span className={`text-sm font-bold ${currentPrice > 0 ? 'text-profit' : 'text-foreground'}`}>{fmt(currentPrice, currentPrice > 100 ? 1 : 3)}</span>
        <span className="text-[10px] text-muted-foreground">USD</span>
      </div>
      {/* Bids */}
      <div className="space-y-px">
        {bids.slice(0, 10).map((b, i) => (
          <div key={i} className="flex items-center relative px-2 py-0.5 rounded-sm hover:bg-white/5 transition-colors">
            <div className="absolute right-0 top-0 bottom-0 bg-profit/10 rounded-sm" style={{ width: `${(b.total / maxTotal) * 100}%` }} />
            <span className="flex-1 text-profit relative z-10">{fmt(b.price, b.price > 100 ? 1 : 3)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(b.amount, 4)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(b.total, 2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
