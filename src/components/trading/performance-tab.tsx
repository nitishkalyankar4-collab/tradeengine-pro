'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { LineChart, Plus } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, AreaChart, Area, Cell,
  BarChart as RechartsBarChart, Bar,
} from 'recharts';
import { fmt, fmtPct, fmtK } from './helpers';

export function PerformanceTab() {
  const performance = useAppStore((s) => s.performance);
  const setTerminalTab = useAppStore((s) => s.setTerminalTab);
  if (!performance) return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading performance data...</div>;

  const hasEquityData = (performance.equityCurve?.length ?? 0) >= 2;

  const metricBox = (label: string, value: string, color?: string) => (
    <div className="rounded-md bg-surface px-3 py-2 space-y-0.5 interactive-hover">
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className={`text-xs font-bold font-mono ${color || 'text-foreground'}`}>{value}</div>
    </div>
  );

  return (
    <div className="space-y-4 h-full overflow-auto">
      <Card className="bg-surface border-border">
        <CardHeader className="p-3 pb-1">
          <CardTitle className="text-xs font-semibold flex items-center gap-1.5"><LineChart className="size-3.5" /> Equity Curve</CardTitle>
        </CardHeader>
        <CardContent className="p-2 pt-0">
          {!hasEquityData ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center justify-center py-12 text-center empty-state-gradient rounded-lg">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-primary/10 mb-4">
                <LineChart className="size-8 text-muted-foreground" />
              </div>
              <p className="font-semibold text-sm text-foreground">Start trading to see your performance curve</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-xs">Execute trades or add them manually to track your progress over time.</p>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => setTerminalTab('journal')}>
                <Plus className="size-3.5 mr-1.5" /> Add Manual Trade
              </Button>
            </motion.div>
          ) : (
            <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={performance.equityCurve || []} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="eqGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.72 0.19 165)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="oklch(0.72 0.19 165)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 6%)" />
              <XAxis dataKey="date" tick={{ fill: 'oklch(0.63 0.01 260)', fontSize: 9 }} tickFormatter={(v) => v?.slice(5)} />
              <YAxis tick={{ fill: 'oklch(0.63 0.01 260)', fontSize: 9 }} tickFormatter={(v) => fmtK(v)} width={55} domain={['auto', 'auto']} />
              <RTooltip contentStyle={{ background: 'oklch(0.12 0.005 260)', border: '1px solid oklch(1 0 0 / 8%)', borderRadius: 8, fontSize: 11 }} />
              <Area type="monotone" dataKey="balance" stroke="oklch(0.72 0.19 165)" fill="url(#eqGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card className="bg-surface border-border">
          <CardHeader className="p-3 pb-1"><CardTitle className="text-xs font-semibold">Daily P&L</CardTitle></CardHeader>
          <CardContent className="p-2 pt-0">
            <ResponsiveContainer width="100%" height={120}>
              <RechartsBarChart data={performance.dailyPnlData || []} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <XAxis dataKey="date" tick={{ fill: 'oklch(0.63 0.01 260)', fontSize: 8 }} tickFormatter={(v) => v?.slice(8)} />
                <YAxis tick={{ fill: 'oklch(0.63 0.01 260)', fontSize: 8 }} tickFormatter={(v) => `$${v}`} width={45} />
                <Bar dataKey="pnl" isAnimationActive={false}>
                  {(performance.dailyPnlData || []).map((d, i) => (
                    <Cell key={i} fill={d.pnl >= 0 ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'} />
                  ))}
                </Bar>
              </RechartsBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="bg-surface border-border">
          <CardHeader className="p-3 pb-1"><CardTitle className="text-xs font-semibold">Weekly Returns</CardTitle></CardHeader>
          <CardContent className="p-2 pt-0">
            <ResponsiveContainer width="100%" height={120}>
              <RechartsBarChart data={performance.weeklyReturns || []} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <XAxis dataKey="week" tick={{ fill: 'oklch(0.63 0.01 260)', fontSize: 9 }} />
                <YAxis tick={{ fill: 'oklch(0.63 0.01 260)', fontSize: 8 }} tickFormatter={(v) => `${v}%`} width={40} />
                <Bar dataKey="return" isAnimationActive={false}>
                  {(performance.weeklyReturns || []).map((d, i) => (
                    <Cell key={i} fill={d.return >= 0 ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'} />
                  ))}
                </Bar>
              </RechartsBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        {metricBox('Total Return', `${fmtPct(performance.totalReturnPercent)}`, performance.totalReturn >= 0 ? 'text-profit' : 'text-loss')}
        {metricBox('CAGR', `${fmtPct(performance.cagr)}`)}
        {metricBox('Max Drawdown', `-${fmt(performance.maxDrawdown)}%`, 'text-loss')}
        {metricBox('Win Rate', `${fmt(performance.winRate)}%`, performance.winRate >= 50 ? 'text-profit' : 'text-warning')}
        {metricBox('Profit Factor', fmt(performance.profitFactor), performance.profitFactor >= 1.5 ? 'text-profit' : 'text-warning')}
        {metricBox('Expectancy', fmt(performance.expectancy), performance.expectancy >= 0 ? 'text-profit' : 'text-loss')}
        {metricBox('Avg Win', fmtK(performance.avgWin), 'text-profit')}
        {metricBox('Avg Loss', fmtK(performance.avgLoss), 'text-loss')}
        {metricBox('W:L Ratio', fmt(performance.avgWinLossRatio))}
        {metricBox('Recovery Factor', fmt(performance.recoveryFactor))}
        {metricBox('Ulcer Index', fmt(performance.ulcerIndex))}
        {metricBox('Avg R:R', fmt(performance.avgRR))}
        {metricBox('Total Trades', String(performance.totalTrades))}
        {metricBox('Best Trade', fmtK(performance.bestTrade), 'text-profit')}
        {metricBox('Worst Trade', fmtK(performance.worstTrade), 'text-loss')}
        {metricBox('Max Consec W', String(performance.maxConsecutiveWins), 'text-profit')}
        {metricBox('Max Consec L', String(performance.maxConsecutiveLosses), 'text-loss')}
        {metricBox('Sharpe', fmt(performance.sharpeRatio))}
      </div>
    </div>
  );
}
