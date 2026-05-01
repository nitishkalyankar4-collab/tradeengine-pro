'use client';

import React, { useState } from 'react';
import { ArrowUpRight, ArrowDownRight, RefreshCw, Zap, ShoppingCart } from 'lucide-react';
import { useAppStore, type TradeData } from '@/lib/store';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { fmt } from './helpers';

export function QuickTradeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const currentPrice = useAppStore((s) => s.currentPrice);
  const selectedSymbol = useAppStore((s) => s.selectedSymbol);
  const addTrade = useAppStore((s) => s.addTrade);
  const [direction, setDirection] = useState<'LONG' | 'SHORT'>('LONG');
  const [size, setSize] = useState('0.01');
  const [submitting, setSubmitting] = useState(false);

  const entryPrice = currentPrice > 0 ? currentPrice : 0;
  const slPct = direction === 'LONG' ? 0.98 : 1.02;
  const tpPct = direction === 'LONG' ? 1.03 : 0.97;
  const sl = entryPrice * slPct;
  const tp = entryPrice * tpPct;
  const notional = entryPrice * parseFloat(size) || 0;

  const handleQuickTrade = () => {
    if (!entryPrice || parseFloat(size) <= 0) {
      toast.error('Invalid trade parameters');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      const newTrade: TradeData = {
        id: `quick-${Date.now()}`,
        symbol: selectedSymbol,
        direction,
        strategy: 'trend_following',
        entryPrice,
        exitPrice: 0,
        stopLoss: Math.round(sl * 100) / 100,
        takeProfit: Math.round(tp * 100) / 100,
        positionSize: parseFloat(size),
        leverage: 1,
        pnl: 0,
        pnlPercent: 0,
        riskReward: 1.5,
        quality: 'B',
        regime: 'RANGING',
        mae: 0,
        mfe: 0,
        holdTime: 0,
        status: 'open',
        enteredAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
      };
      addTrade(newTrade);
      toast.success(`Quick trade added: ${selectedSymbol} ${direction}`);
      setSubmitting(false);
      onOpenChange(false);
    }, 200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-background border-border max-w-sm">
        <DialogHeader>
          <DialogTitle className="text-sm flex items-center gap-2">
            <ShoppingCart className="size-4 text-primary" /> Quick Trade
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          {/* Direction toggle */}
          <div className="flex gap-2">
            {(['LONG', 'SHORT'] as const).map((dir) => (
              <button key={dir} onClick={() => setDirection(dir)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-bold transition-all border ${
                  direction === dir
                    ? dir === 'LONG' ? 'border-profit bg-profit/10 text-profit shadow-[0_0_12px_oklch(0.72_0.19_165/20%)]' : 'border-loss bg-loss/10 text-loss shadow-[0_0_12px_oklch(0.65_0.22_25/20%)]'
                    : 'border-border text-muted-foreground hover:text-foreground'
                }`}>
                {dir === 'LONG' ? <ArrowUpRight className="size-4 mx-auto mb-0.5" /> : <ArrowDownRight className="size-4 mx-auto mb-0.5" />}
                {dir}
              </button>
            ))}
          </div>

          {/* Symbol + Price */}
          <div className="flex justify-between bg-surface rounded-lg px-3 py-2">
            <span className="text-xs text-muted-foreground">{selectedSymbol}</span>
            <span className="text-sm font-mono font-bold">{entryPrice > 0 ? fmt(entryPrice, entryPrice > 100 ? 1 : 3) : '—'}</span>
          </div>

          {/* Position Size */}
          <div className="space-y-1.5">
            <Label className="text-xs">Position Size</Label>
            <Input type="number" step="any" value={size} onChange={(e) => setSize(e.target.value)} className="bg-surface font-mono text-sm" />
            <div className="text-[10px] text-muted-foreground">Notional: ${notional > 0 ? notional.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '0.00'}</div>
          </div>

          {/* SL/TP Preview */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-loss/5 border border-loss/15 rounded-lg px-3 py-2">
              <div className="text-[10px] text-muted-foreground">Stop Loss</div>
              <div className="text-sm font-mono font-bold text-loss">{fmt(sl, sl > 100 ? 1 : 3)}</div>
            </div>
            <div className="bg-profit/5 border border-profit/15 rounded-lg px-3 py-2">
              <div className="text-[10px] text-muted-foreground">Take Profit</div>
              <div className="text-sm font-mono font-bold text-profit">{fmt(tp, tp > 100 ? 1 : 3)}</div>
            </div>
          </div>

          {/* Submit */}
          <Button onClick={handleQuickTrade} disabled={submitting || !entryPrice} className={`w-full ${direction === 'LONG' ? 'bg-profit hover:bg-profit/90 text-primary-foreground' : 'bg-loss hover:bg-loss/90 text-white'}`}>
            {submitting ? <RefreshCw className="size-4 mr-1.5 animate-spin" /> : <Zap className="size-4 mr-1.5" />}
            {submitting ? 'Placing...' : `Place ${direction}`}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
