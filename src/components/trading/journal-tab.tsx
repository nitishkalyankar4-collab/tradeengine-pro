'use client';

import React, { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  ChevronDown, ChevronUp, Filter, SortAsc, SortDesc,
  History, BookOpen, Plus, Signal, ArrowUpRight, ArrowDownRight,
  RefreshCw, CheckCircle2, Trophy, Target, TrendingUp, DollarSign,
  BookMarked,
} from 'lucide-react';
import { useAppStore, type TradeData } from '@/lib/store';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import { fmt, fmtPct, fmtHoldTime, fmtDateTime, STRATEGY_LABELS, QUALITY_COLORS } from './helpers';

// Status filter options
const STATUS_FILTERS = ['all', 'open', 'closed', 'winning', 'losing'] as const;
type StatusFilter = typeof STATUS_FILTERS[number];

export function JournalTab() {
  const trades = useAppStore((s) => s.trades);
  const addTrade = useAppStore((s) => s.addTrade);
  const selectedSymbol = useAppStore((s) => s.selectedSymbol);
  const [filterStrategy, setFilterStrategy] = useState('all');
  const [filterDir, setFilterDir] = useState('all');
  const [filterStatus, setFilterStatus] = useState<StatusFilter>('all');
  const [sortField, setSortField] = useState<'date' | 'pnl'>('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tradeForm, setTradeForm] = useState({
    symbol: selectedSymbol,
    direction: 'LONG' as 'LONG' | 'SHORT',
    entryPrice: '',
    exitPrice: '',
    stopLoss: '',
    takeProfit: '',
    positionSize: '',
    strategy: 'trend_following' as string,
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const resetForm = useCallback(() => {
    setTradeForm({
      symbol: selectedSymbol,
      direction: 'LONG',
      entryPrice: '',
      exitPrice: '',
      stopLoss: '',
      takeProfit: '',
      positionSize: '',
      strategy: 'trend_following',
      notes: '',
    });
  }, [selectedSymbol]);

  const handleSubmitTrade = useCallback(() => {
    if (!tradeForm.entryPrice || !tradeForm.positionSize) {
      toast.error('Entry Price and Position Size are required');
      return;
    }
    const entry = parseFloat(tradeForm.entryPrice);
    const exit = parseFloat(tradeForm.exitPrice) || 0;
    const sl = parseFloat(tradeForm.stopLoss) || 0;
    const tp = parseFloat(tradeForm.takeProfit) || 0;
    if (entry <= 0) {
      toast.error('Entry Price must be greater than 0');
      return;
    }
    if (parseFloat(tradeForm.positionSize) <= 0) {
      toast.error('Position Size must be greater than 0');
      return;
    }

    setSubmitting(true);
    setTimeout(() => {
      const pnl = exit > 0
        ? (tradeForm.direction === 'LONG' ? exit - entry : entry - exit) * parseFloat(tradeForm.positionSize)
        : 0;
      const pnlPct = entry > 0 && pnl !== 0 ? (pnl / (entry * parseFloat(tradeForm.positionSize))) * 100 : 0;
      const newTrade: TradeData = {
        id: `manual-${Date.now()}`,
        symbol: tradeForm.symbol,
        direction: tradeForm.direction,
        strategy: tradeForm.strategy as TradeData['strategy'],
        entryPrice: entry,
        exitPrice: exit || entry,
        stopLoss: sl,
        takeProfit: tp,
        positionSize: parseFloat(tradeForm.positionSize),
        leverage: 1,
        pnl,
        pnlPercent: pnlPct,
        riskReward: sl > 0 && tp > 0 ? (Math.abs(tp - entry) / Math.abs(entry - sl)) : 0,
        quality: 'B',
        regime: 'RANGING',
        mae: 0,
        mfe: 0,
        holdTime: 0,
        status: exit > 0 ? 'closed' : 'open',
        enteredAt: new Date().toISOString(),
        closedAt: exit > 0 ? new Date().toISOString() : undefined,
        createdAt: new Date().toISOString(),
      };
      addTrade(newTrade);
      toast.success(`Trade added: ${tradeForm.symbol} ${tradeForm.direction}`);
      setSubmitting(false);
      setDialogOpen(false);
      resetForm();
    }, 300);
  }, [tradeForm, addTrade, resetForm]);

  const filtered = useMemo(() => {
    let list = [...trades];
    if (filterStrategy !== 'all') list = list.filter((t) => t.strategy === filterStrategy);
    if (filterDir !== 'all') list = list.filter((t) => t.direction === filterDir);
    if (filterStatus !== 'all') {
      list = list.filter((t) => {
        switch (filterStatus) {
          case 'open': return t.status === 'open';
          case 'closed': return t.status === 'closed';
          case 'winning': return t.pnl > 0;
          case 'losing': return t.pnl < 0;
          default: return true;
        }
      });
    }
    list.sort((a, b) => {
      const va = sortField === 'date' ? new Date(a.createdAt).getTime() : a.pnl;
      const vb = sortField === 'date' ? new Date(b.createdAt).getTime() : b.pnl;
      return sortAsc ? va - vb : vb - va;
    });
    return list;
  }, [trades, filterStrategy, filterDir, filterStatus, sortField, sortAsc]);

  // Compute summary stats
  const stats = useMemo(() => {
    const closedTrades = trades.filter((t) => t.status === 'closed');
    const wins = closedTrades.filter((t) => t.pnl > 0);
    const winRate = closedTrades.length > 0 ? (wins.length / closedTrades.length) * 100 : 0;
    const avgPnl = closedTrades.length > 0 ? closedTrades.reduce((sum, t) => sum + t.pnl, 0) / closedTrades.length : 0;
    const bestTrade = closedTrades.length > 0 ? Math.max(...closedTrades.map((t) => t.pnl)) : 0;
    return {
      totalTrades: trades.length,
      winRate,
      avgPnl,
      bestTrade,
      wins: wins.length,
      closedCount: closedTrades.length,
    };
  }, [trades]);

  // SVG ring chart for win rate
  const ringRadius = 36;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (stats.winRate / 100) * ringCircumference;

  return (
    <div className="space-y-3 h-full overflow-auto">
      {/* Summary Stats Row */}
      {trades.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {/* Win Rate Donut */}
          <div className="col-span-2 sm:col-span-1 flex flex-col items-center justify-center market-overview-card">
            <div className="relative">
              <svg width="80" height="80" viewBox="0 0 80 80" className="win-rate-ring">
                {/* Background ring */}
                <circle cx="40" cy="40" r={ringRadius} fill="none" stroke="oklch(1 0 0 / 8%)" strokeWidth="6" />
                {/* Win rate ring */}
                <circle
                  cx="40" cy="40" r={ringRadius}
                  fill="none"
                  stroke={stats.winRate >= 50 ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm font-bold font-mono">{stats.winRate.toFixed(0)}%</span>
                <span className="text-[8px] text-muted-foreground">Win Rate</span>
              </div>
            </div>
          </div>

          {/* Total Trades */}
          <div className="market-overview-card flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-oklch(0.7_0.15_250/15%)">
              <BookMarked className="size-4 text-blue-400" />
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Total Trades</div>
              <div className="text-sm font-bold font-mono">{stats.totalTrades}</div>
            </div>
          </div>

          {/* Win Rate (text) */}
          <div className="market-overview-card flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-oklch(0.72_0.19_165/15%)">
              <Trophy className="size-4 text-profit" />
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Wins / Losses</div>
              <div className="text-sm font-bold font-mono">
                <span className="text-profit">{stats.wins}</span>
                <span className="text-muted-foreground"> / </span>
                <span className="text-loss">{stats.closedCount - stats.wins}</span>
              </div>
            </div>
          </div>

          {/* Avg P&L */}
          <div className="market-overview-card flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-oklch(0.77_0.15_70/15%)">
              <DollarSign className="size-4 text-warning" />
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Avg P&L</div>
              <div className={`text-sm font-bold font-mono ${stats.avgPnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                {stats.avgPnl >= 0 ? '+' : ''}{fmt(stats.avgPnl)}
              </div>
            </div>
          </div>

          {/* Best Trade */}
          <div className="market-overview-card flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-oklch(0.72_0.19_165/15%)">
              <Target className="size-4 text-profit" />
            </div>
            <div>
              <div className="text-[10px] text-muted-foreground">Best Trade</div>
              <div className="text-sm font-bold font-mono text-profit">+{fmt(stats.bestTrade)}</div>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button size="sm" className="h-7 text-xs">
              <Plus className="size-3.5 mr-1" /> Add Trade
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-background border-border max-w-md max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-sm">Add Manual Trade</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 pt-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Symbol</Label>
                <Input value={tradeForm.symbol} onChange={(e) => setTradeForm((p) => ({ ...p, symbol: e.target.value }))} className="bg-surface font-mono text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Direction</Label>
                <div className="flex gap-2">
                  {(['LONG', 'SHORT'] as const).map((dir) => (
                    <button key={dir} onClick={() => setTradeForm((p) => ({ ...p, direction: dir }))}
                      className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all border ${
                        tradeForm.direction === dir
                          ? dir === 'LONG' ? 'border-profit bg-profit/10 text-profit' : 'border-loss bg-loss/10 text-loss'
                          : 'border-border text-muted-foreground hover:text-foreground'
                      }`}>
                      {dir === 'LONG' ? <ArrowUpRight className="size-4 mx-auto mb-0.5" /> : <ArrowDownRight className="size-4 mx-auto mb-0.5" />}
                      {dir}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Entry Price <span className="text-loss">*</span></Label>
                  <Input type="number" step="any" value={tradeForm.entryPrice} onChange={(e) => setTradeForm((p) => ({ ...p, entryPrice: e.target.value }))} placeholder="0.00" className="bg-surface font-mono text-sm" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Exit Price</Label>
                  <Input type="number" step="any" value={tradeForm.exitPrice} onChange={(e) => setTradeForm((p) => ({ ...p, exitPrice: e.target.value }))} placeholder="0.00" className="bg-surface font-mono text-sm" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs">Stop Loss</Label>
                  <Input type="number" step="any" value={tradeForm.stopLoss} onChange={(e) => setTradeForm((p) => ({ ...p, stopLoss: e.target.value }))} placeholder="0.00" className="bg-surface font-mono text-sm" />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">Take Profit</Label>
                  <Input type="number" step="any" value={tradeForm.takeProfit} onChange={(e) => setTradeForm((p) => ({ ...p, takeProfit: e.target.value }))} placeholder="0.00" className="bg-surface font-mono text-sm" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Position Size <span className="text-loss">*</span></Label>
                <Input type="number" step="any" value={tradeForm.positionSize} onChange={(e) => setTradeForm((p) => ({ ...p, positionSize: e.target.value }))} placeholder="0.00" className="bg-surface font-mono text-sm" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Strategy</Label>
                <select value={tradeForm.strategy} onChange={(e) => setTradeForm((p) => ({ ...p, strategy: e.target.value }))}
                  className="w-full bg-surface border border-border rounded-md px-3 py-2 text-foreground text-sm focus:outline-none focus:ring-1 focus:ring-primary">
                  <option value="trend_following">Trend Following</option>
                  <option value="mean_reversion">Mean Reversion</option>
                  <option value="breakout">Breakout</option>
                  <option value="smc">Smart Money Concepts</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Notes</Label>
                <Textarea value={tradeForm.notes} onChange={(e) => setTradeForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Optional trade notes..." className="bg-surface text-sm resize-none" rows={3} />
              </div>
              <Button onClick={handleSubmitTrade} disabled={submitting} className="w-full">
                {submitting ? <RefreshCw className="size-4 mr-1.5 animate-spin" /> : <CheckCircle2 className="size-4 mr-1.5" />}
                {submitting ? 'Saving...' : 'Add Trade'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* Status filter buttons */}
        <div className="flex gap-1">
          {STATUS_FILTERS.map((sf) => (
            <button key={sf} onClick={() => setFilterStatus(sf)}
              className={`px-2 py-1 rounded text-xs font-medium transition-all border ${
                filterStatus === sf
                  ? 'status-filter-active border'
                  : 'border-transparent text-muted-foreground hover:text-foreground interactive-hover'
              }`}>
              {sf.charAt(0).toUpperCase() + sf.slice(1)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Filter className="size-3.5" /> Strategy:
          <select value={filterStrategy} onChange={(e) => setFilterStrategy(e.target.value)}
            className="bg-surface border border-border rounded px-2 py-1 text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="all">All</option>
            <option value="trend_following">Trend</option>
            <option value="mean_reversion">Mean Rev</option>
            <option value="breakout">Breakout</option>
            <option value="smc">SMC</option>
          </select>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          Direction:
          <select value={filterDir} onChange={(e) => setFilterDir(e.target.value)}
            className="bg-surface border border-border rounded px-2 py-1 text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary">
            <option value="all">All</option>
            <option value="LONG">Long</option>
            <option value="SHORT">Short</option>
          </select>
        </div>
        <button onClick={() => { setSortField('pnl'); setSortAsc(!sortAsc); }}
          className="interactive-hover flex items-center gap-1 text-xs text-muted-foreground px-2 py-1 rounded bg-surface border border-border">
          {sortAsc ? <SortAsc className="size-3" /> : <SortDesc className="size-3" />} Sort P&L {sortField === 'pnl' && (sortAsc ? '↑' : '↓')}
        </button>
        <button onClick={() => { setSortField('date'); setSortAsc(!sortAsc); }}
          className="interactive-hover flex items-center gap-1 text-xs text-muted-foreground px-2 py-1 rounded bg-surface border border-border">
          <History className="size-3" /> Sort Date {sortField === 'date' && (sortAsc ? '↑' : '↓')}
        </button>
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} trades</span>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-surface border-border empty-state-gradient">
          <CardContent className="p-10 text-center text-muted-foreground">
            <div className="mx-auto size-16 rounded-2xl bg-oklch(0.72_0.19_165/10%) flex items-center justify-center mb-4">
              <BookOpen className="size-8 opacity-40" />
            </div>
            <p className="font-semibold text-foreground text-sm">No trades yet</p>
            <p className="text-xs mt-2 max-w-xs mx-auto leading-relaxed">
              {trades.length === 0
                ? 'Your trading journal is empty. Start by adding a manual trade or let the engine execute automatically.'
                : 'No trades match the current filters. Try adjusting your filter criteria.'}
            </p>
            {trades.length === 0 && (
              <Button size="sm" variant="outline" className="mt-4 text-xs" onClick={() => setDialogOpen(true)}>
                <Plus className="size-3.5 mr-1" /> Add Your First Trade
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((trade) => {
            const isExpanded = expandedId === trade.id;
            const meta = STRATEGY_LABELS[trade.strategy] || { label: trade.strategy, color: 'text-foreground', icon: <Signal className="size-4" /> };
            return (
              <Card key={trade.id} className={`bg-surface border-border ${trade.pnl >= 0 ? 'hover:border-profit/20' : 'hover:border-loss/20'} transition-all interactive-hover`}>
                <CardContent className="p-3">
                  <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : trade.id)}>
                    <div className="flex items-center gap-2.5">
                      <span className={meta.color}>{meta.icon}</span>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-semibold">
                          {trade.symbol}
                          <Badge variant={trade.direction === 'LONG' ? 'default' : 'destructive'} className="text-[10px] px-1.5 py-0">{trade.direction}</Badge>
                          <Badge className={`${QUALITY_COLORS[trade.quality] || ''} text-[10px] px-1.5 py-0 border`}>{trade.quality}</Badge>
                          {trade.status === 'open' && <Badge variant="outline" className="text-[10px] px-1.5 py-0 border-warning text-warning">Open</Badge>}
                        </div>
                        <div className="text-xs text-muted-foreground">{meta.label} · {fmtDateTime(trade.createdAt)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className={`text-sm font-bold font-mono ${trade.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                          {trade.pnl >= 0 ? '+' : ''}{fmt(trade.pnl)}
                        </div>
                        <div className="text-[10px] text-muted-foreground font-mono">{fmtPct(trade.pnlPercent)} · {fmtHoldTime(trade.holdTime)}</div>
                      </div>
                      {isExpanded ? <ChevronUp className="size-4 text-muted-foreground" /> : <ChevronDown className="size-4 text-muted-foreground" />}
                    </div>
                  </div>
                  {isExpanded && (
                    <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="mt-3 pt-3 border-t border-border">
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                        <div><span className="text-muted-foreground">Entry</span><div>{fmt(trade.entryPrice, trade.entryPrice > 100 ? 1 : 3)}</div></div>
                        <div><span className="text-muted-foreground">Exit</span><div>{fmt(trade.exitPrice, trade.exitPrice > 100 ? 1 : 3)}</div></div>
                        <div><span className="text-loss">SL</span><div className="text-loss">{fmt(trade.stopLoss, trade.stopLoss > 100 ? 1 : 3)}</div></div>
                        <div><span className="text-profit">TP</span><div className="text-profit">{fmt(trade.takeProfit, trade.takeProfit > 100 ? 1 : 3)}</div></div>
                        <div><span className="text-muted-foreground">Size</span><div>{trade.positionSize}</div></div>
                        <div><span className="text-muted-foreground">Leverage</span><div>{trade.leverage}x</div></div>
                        <div><span className="text-muted-foreground">R:R</span><div>{fmt(trade.riskReward)}:1</div></div>
                        <div><span className="text-muted-foreground">Regime</span><div>{trade.regime}</div></div>
                      </div>
                      <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                        <span>MAE: {fmt(trade.mae)}%</span>
                        <span>MFE: {fmt(trade.mfe)}%</span>
                      </div>
                    </motion.div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
