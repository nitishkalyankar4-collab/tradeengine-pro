'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Radio, Signal, ArrowUpRight, ArrowDownRight,
  Bell, AlertTriangle, TrendingUp, ShieldAlert, CandlestickChart, Activity,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { fmt, REGIME_COLORS, STRATEGY_LABELS, QUALITY_COLORS } from './helpers';

// Mock activity feed items
const MOCK_ACTIVITIES: {
  id: string;
  type: 'signal' | 'risk' | 'pattern' | 'system';
  message: string;
  severity: 'info' | 'warning' | 'success' | 'error';
  timestamp: string;
  relativeTime: string;
}[] = [
  {
    id: 'a1',
    type: 'signal',
    message: 'Strategy signal generated: BTCUSDT LONG A+ quality',
    severity: 'success',
    timestamp: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
    relativeTime: '2m ago',
  },
  {
    id: 'a2',
    type: 'risk',
    message: 'Risk alert: Daily drawdown approaching limit (85% used)',
    severity: 'warning',
    timestamp: new Date(Date.now() - 7 * 60 * 1000).toISOString(),
    relativeTime: '7m ago',
  },
  {
    id: 'a3',
    type: 'pattern',
    message: 'New candle pattern detected: Bullish Engulfing on 15m',
    severity: 'info',
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    relativeTime: '15m ago',
  },
  {
    id: 'a4',
    type: 'signal',
    message: 'ETHUSDT SHORT signal: Mean Reversion B quality',
    severity: 'success',
    timestamp: new Date(Date.now() - 22 * 60 * 1000).toISOString(),
    relativeTime: '22m ago',
  },
  {
    id: 'a5',
    type: 'system',
    message: 'Market regime changed: TRENDING → RANGING',
    severity: 'warning',
    timestamp: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
    relativeTime: '35m ago',
  },
  {
    id: 'a6',
    type: 'risk',
    message: 'Position size auto-reduced due to consecutive losses',
    severity: 'error',
    timestamp: new Date(Date.now() - 48 * 60 * 1000).toISOString(),
    relativeTime: '48m ago',
  },
  {
    id: 'a7',
    type: 'pattern',
    message: 'SOLUSDT: Volume spike detected (+340% above average)',
    severity: 'info',
    timestamp: new Date(Date.now() - 61 * 60 * 1000).toISOString(),
    relativeTime: '1h ago',
  },
  {
    id: 'a8',
    type: 'system',
    message: 'Engine health check: All subsystems operational',
    severity: 'success',
    timestamp: new Date(Date.now() - 90 * 60 * 1000).toISOString(),
    relativeTime: '1h ago',
  },
];

const SEVERITY_CONFIG = {
  info: { dot: 'bg-blue-400', icon: <Activity className="size-3.5 text-blue-400" /> },
  warning: { dot: 'bg-warning', icon: <AlertTriangle className="size-3.5 text-warning" /> },
  success: { dot: 'bg-profit', icon: <TrendingUp className="size-3.5 text-profit" /> },
  error: { dot: 'bg-loss', icon: <ShieldAlert className="size-3.5 text-loss" /> },
};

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

      {/* Recent Activity Feed */}
      <Card className="bg-surface border-border">
        <CardContent className="p-3">
          <div className="flex items-center gap-2 mb-3">
            <Bell className="size-3.5 text-primary" />
            <span className="text-xs font-semibold">Recent Activity</span>
            <span className="live-badge ml-auto">LIVE</span>
          </div>
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {MOCK_ACTIVITIES.map((activity, idx) => {
              const config = SEVERITY_CONFIG[activity.severity];
              return (
                <motion.div
                  key={activity.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className="activity-item flex items-start gap-2.5 rounded-md px-2.5 py-2">
                  <span className="mt-0.5">{config.icon}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-foreground leading-tight">{activity.message}</span>
                      <span className={`size-1.5 rounded-full ${config.dot} shrink-0 mt-0.5`} />
                    </div>
                    <div className="text-[9px] text-muted-foreground mt-0.5">{activity.relativeTime}</div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </CardContent>
      </Card>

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
