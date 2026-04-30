'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Radio, Signal, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { fmt, REGIME_COLORS, STRATEGY_LABELS, QUALITY_COLORS } from './helpers';

export function SignalsTab() {
  const signals = useAppStore((s) => s.signals);
  const engine = useAppStore((s) => s.engine);
  const [selectedStrategy, setSelectedStrategy] = useState<string>('all');

  const filtered = selectedStrategy === 'all' ? signals : signals.filter((s) => s.strategy === selectedStrategy);
  const regime = engine.marketRegime;

  return (
    <div className="space-y-4 h-full overflow-auto">
      {/* Regime + filters */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs">Market Regime</Badge>
          <Badge className={`${REGIME_COLORS[regime] || 'bg-gray-500/20 text-gray-300'} text-xs font-semibold`}>{regime}</Badge>
        </div>
        <div className="flex gap-1.5">
          {['all', 'trend_following', 'mean_reversion', 'breakout', 'smc'].map((k) => (
            <button key={k} onClick={() => setSelectedStrategy(k)}
              className={`px-2.5 py-1 rounded text-xs font-medium transition-all border interactive-hover ${selectedStrategy === k ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground'}`}>
              {k === 'all' ? 'All' : STRATEGY_LABELS[k]?.label?.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-surface border-border empty-state-gradient">
          <CardContent className="p-8 text-center text-muted-foreground">
            <Radio className="mx-auto size-10 mb-3 opacity-30" />
            <p className="font-medium">No active signals</p>
            <p className="text-sm mt-1">Waiting for strategy triggers...</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {filtered.map((sig) => {
            const meta = STRATEGY_LABELS[sig.strategy] || { label: sig.strategy, color: 'text-foreground', icon: <Signal className="size-4" /> };
            return (
              <motion.div key={sig.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                <Card className={`bg-surface border-border ${sig.direction === 'LONG' ? 'hover:border-profit/30' : 'hover:border-loss/30'} transition-all interactive-hover`}>
                  <CardContent className="p-4 space-y-3">
                    {/* Header */}
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className={meta.color}>{meta.icon}</span>
                        <span className="font-semibold text-sm">{meta.label}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Badge className={`${QUALITY_COLORS[sig.quality]} text-xs border`}>{sig.quality}</Badge>
                        <Badge variant={sig.direction === 'LONG' ? 'default' : 'destructive'} className="text-xs font-bold">
                          {sig.direction === 'LONG' ? <ArrowUpRight className="size-3 mr-0.5" /> : <ArrowDownRight className="size-3 mr-0.5" />}
                          {sig.direction}
                        </Badge>
                      </div>
                    </div>
                    {/* Entry/SL/TP */}
                    <div className="grid grid-cols-3 gap-2 text-xs font-mono">
                      <div><span className="text-muted-foreground">Entry</span><div className="font-semibold">{fmt(sig.entryPrice, sig.entryPrice > 100 ? 1 : 3)}</div></div>
                      <div><span className="text-loss">SL</span><div className="font-semibold text-loss">{fmt(sig.stopLoss, sig.stopLoss > 100 ? 1 : 3)}</div></div>
                      <div><span className="text-profit">TP1</span><div className="font-semibold text-profit">{fmt(sig.takeProfit1, sig.takeProfit1 > 100 ? 1 : 3)}</div></div>
                    </div>
                    {/* Confidence bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">Confidence</span>
                        <span className="font-mono">{(sig.confidence * 100).toFixed(0)}%</span>
                      </div>
                      <Progress value={sig.confidence * 100} className="h-1.5" />
                    </div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">R:R</span>
                      <span className="font-mono font-bold">{sig.riskReward.toFixed(1)}:1</span>
                    </div>
                    {/* Reasoning */}
                    {sig.reasoning.length > 0 && (
                      <div className="space-y-0.5">
                        {sig.reasoning.slice(0, 4).map((r, i) => (
                          <div key={i} className="text-[11px] text-muted-foreground flex items-start gap-1.5">
                            <span className="text-primary mt-0.5">•</span>
                            <span>{r}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
