'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Power, Play, Gauge, Target, AlertTriangle, Info, TrendingUp, TrendingDown, BarChart2 } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { toast } from 'sonner';
import { fmt, fmtPct, fmtK } from './helpers';

export function RiskTab() {
  const risk = useAppStore((s) => s.risk);
  const setRisk = useAppStore((s) => s.setRisk);
  const profile = useAppStore((s) => s.profile);
  const [confirmKill, setConfirmKill] = useState(false);

  const toggleKillSwitch = () => {
    if (risk.killSwitchActive) {
      setRisk({ killSwitchActive: false, killSwitchReason: '', tradingEnabled: true });
      toast.success('Kill switch deactivated');
    } else {
      if (!confirmKill) { setConfirmKill(true); return; }
      setRisk({ killSwitchActive: true, killSwitchReason: 'Manual activation', tradingEnabled: false });
      toast.error('KILL SWITCH ACTIVATED — All trading halted');
      setConfirmKill(false);
    }
  };

  const isRiskEmpty = risk.dailyPnl === 0 && risk.weeklyPnl === 0 && risk.monthlyPnl === 0
    && risk.totalTrades === 0 && risk.maxDrawdown === 0 && risk.var95 === 0;

  const pnlCard = (label: string, value: number, sub: string) => (
    <div className="rounded-lg bg-surface p-3 space-y-1 interactive-hover">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`text-lg font-bold font-mono ${value >= 0 ? 'text-profit' : 'text-loss'}`}>
        {value >= 0 ? '+' : ''}{fmt(value)}
      </div>
      <div className="text-xs text-muted-foreground">{sub}</div>
    </div>
  );

  const metricBox = (label: string, value: string, color?: string) => (
    <div className="rounded-lg bg-surface p-3 space-y-1 interactive-hover">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`text-sm font-bold font-mono ${color || 'text-foreground'}`}>{value}</div>
    </div>
  );

  // Market sentiment mock data
  const bullishPercent = 62;
  const bearishPercent = 100 - bullishPercent;

  return (
    <div className="space-y-4 h-full overflow-auto">
      {isRiskEmpty && (
        <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-3 rounded-lg bg-blue-500/5 border border-blue-500/15 px-4 py-3">
            <Info className="size-4 text-blue-400 shrink-0" />
            <div>
              <p className="text-xs font-medium text-blue-300">No trading activity yet</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">Risk metrics will populate as you execute trades.</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* Market Sentiment Widget */}
      <Card className="bg-surface border-border">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-semibold flex items-center gap-1.5">
              <BarChart2 className="size-3.5" />
              Market Sentiment (24h)
            </div>
            <Badge variant="outline" className="text-[10px]">Live</Badge>
          </div>

          {/* Sentiment Bar */}
          <div className="space-y-2">
            <div className="sentiment-bar flex">
              <div className="sentiment-bullish h-full" style={{ width: `${bullishPercent}%` }} />
              <div className="sentiment-bearish h-full" style={{ width: `${bearishPercent}%` }} />
            </div>

            {/* Labels */}
            <div className="flex justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <TrendingUp className="size-3 text-profit" />
                <span className="text-profit font-semibold">{bullishPercent}%</span>
                <span className="text-muted-foreground">Bullish</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-muted-foreground">Bearish</span>
                <span className="text-loss font-semibold">{bearishPercent}%</span>
                <TrendingDown className="size-3 text-loss" />
              </div>
            </div>

            {/* Additional sentiment indicators */}
            <div className="grid grid-cols-3 gap-2 mt-2 pt-2 border-t border-border">
              <div className="text-center">
                <div className="text-[10px] text-muted-foreground">Long/Short Ratio</div>
                <div className="text-xs font-bold font-mono text-profit">1.63</div>
              </div>
              <div className="text-center">
                <div className="text-[10px] text-muted-foreground">Funding Rate</div>
                <div className="text-xs font-bold font-mono text-profit">+0.012%</div>
              </div>
              <div className="text-center">
                <div className="text-[10px] text-muted-foreground">Open Interest</div>
                <div className="text-xs font-bold font-mono text-foreground">+$1.2B</div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className={`border-2 ${risk.killSwitchActive ? 'border-loss bg-loss/5' : 'border-border bg-surface'}`}>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex size-10 items-center justify-center rounded-full ${risk.killSwitchActive ? 'bg-loss/20' : 'bg-muted'}`}>
                <Power className={`size-5 ${risk.killSwitchActive ? 'text-loss' : 'text-muted-foreground'}`} />
              </div>
              <div>
                <div className="font-semibold text-sm">Emergency Kill Switch</div>
                <div className="text-xs text-muted-foreground">
                  {risk.killSwitchActive ? `ACTIVE: ${risk.killSwitchReason}` : 'Halts all trading activity'}
                </div>
              </div>
            </div>
            <Button
              variant={risk.killSwitchActive ? 'outline' : 'destructive'}
              size="sm"
              onClick={toggleKillSwitch}
              className={risk.killSwitchActive ? '' : 'animate-pulse'}
            >
              {risk.killSwitchActive ? (
                <><Play className="size-4 mr-1.5" /> Reactivate</>
              ) : (
                <><Power className="size-4 mr-1.5" /> {confirmKill ? 'CONFIRM?' : 'Kill Switch'}</>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-3 gap-3">
        {pnlCard('Daily P&L', risk.dailyPnl, fmtPct(risk.dailyPnlPercent))}
        {pnlCard('Weekly P&L', risk.weeklyPnl, fmtPct((risk.weeklyPnl / (profile?.currentBalance || 10000)) * 100))}
        {pnlCard('Monthly P&L', risk.monthlyPnl, fmtPct((risk.monthlyPnl / (profile?.currentBalance || 10000)) * 100))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card className="bg-surface border-border">
          <CardContent className="p-4 space-y-3">
            <div className="text-xs font-semibold flex items-center gap-1.5"><Gauge className="size-3.5" /> Drawdowns</div>
            {[
              { label: 'Daily', val: risk.dailyDrawdown },
              { label: 'Weekly', val: risk.weeklyDrawdown },
              { label: 'Monthly', val: risk.monthlyDrawdown },
              { label: 'Max', val: risk.maxDrawdown },
            ].map((d) => (
              <div key={d.label} className="space-y-1">
                <div className="flex justify-between text-xs"><span className="text-muted-foreground">{d.label}</span><span className="font-mono text-loss">-{fmt(d.val)}%</span></div>
                <Progress value={Math.min(d.val * 5, 100)} className="h-1.5" />
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="bg-surface border-border">
          <CardContent className="p-4 space-y-3">
            <div className="text-xs font-semibold flex items-center gap-1.5"><Target className="size-3.5" /> Risk Budget</div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Daily Risk Used</span><span className="font-mono">{fmt(risk.dailyRiskUsed)} / {fmt(risk.dailyRiskBudget)}</span></div>
              <Progress value={(risk.dailyRiskUsed / risk.dailyRiskBudget) * 100} className="h-2" />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Capital Deployed</span><span className="font-mono">{fmt(risk.deployedPercent)}%</span></div>
              <Progress value={risk.deployedPercent} className="h-2" />
            </div>
            <div className="flex items-center gap-2 pt-1">
              {risk.reducedSizing && <Badge variant="outline" className="text-warning border-warning/30 text-xs"><AlertTriangle className="size-3 mr-1" /> Reduced Sizing ({((1 - risk.sizingReduction) * 100).toFixed(0)}%)</Badge>}
              <span className="text-xs text-muted-foreground">{risk.openPositions} open positions</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2">
        {metricBox('VaR (95%)', fmtK(risk.var95), 'text-warning')}
        {metricBox('Sharpe', fmt(risk.sharpeRatio))}
        {metricBox('Sortino', fmt(risk.sortinoRatio))}
        {metricBox('Calmar', fmt(risk.calmarRatio))}
        {metricBox('Consec. Wins', String(risk.consecutiveWins), 'text-profit')}
        {metricBox('Consec. Losses', String(risk.consecutiveLosses), risk.consecutiveLosses >= 3 ? 'text-loss' : undefined)}
      </div>
    </div>
  );
}
