'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3, TrendingUp, Target, Shield, Zap,
  Brain, ShieldCheck, Flame, Activity, LineChart, BookOpen,
  Settings, ChevronDown, ChevronUp,
  RefreshCw, AlertTriangle, CheckCircle2, ArrowRight,
  ArrowLeft, CandlestickChart, Menu,
  PieChart, ArrowUpRight, ArrowDownRight, Play,
  Power, Filter, SortAsc, SortDesc,
  BarChart2, Gauge, Waves,
  GitBranch, Radio, Signal, History, DollarSign,
} from 'lucide-react';
import { useAppStore, type Candle, type StrategySignal, type RiskState, type PerformanceMetrics, type EngineState, type TradeData, type OrderBookLevel } from '@/lib/store';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Bar, XAxis, YAxis, CartesianGrid, Tooltip as RTooltip,
  ResponsiveContainer, AreaChart, Area, Cell,
  BarChart as RechartsBarChart,
} from 'recharts';
import { toast } from 'sonner';

// ──────────────────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────────────────
function fmt(n: number, dec = 2): string { return n.toFixed(dec); }
function fmtK(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}
function fmtPct(n: number): string { return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`; }
function fmtTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function fmtDateTime(iso: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}
function fmtHoldTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
function fmtVolume(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return v.toFixed(1);
}

const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'] as const;
const TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1D'] as const;

const STRATEGY_LABELS: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  trend_following: { label: 'Trend Following', color: 'text-blue-400', icon: <TrendingUp className="size-4" /> },
  mean_reversion: { label: 'Mean Reversion', color: 'text-purple-400', icon: <GitBranch className="size-4" /> },
  breakout: { label: 'Breakout', color: 'text-orange-400', icon: <Zap className="size-4" /> },
  smc: { label: 'Smart Money', color: 'text-cyan-400', icon: <Brain className="size-4" /> },
};

const QUALITY_COLORS: Record<string, string> = {
  'A+': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'A': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'B': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'C': 'bg-red-500/20 text-red-300 border-red-500/30',
};

const REGIME_COLORS: Record<string, string> = {
  TRENDING: 'bg-blue-500/20 text-blue-300',
  RANGING: 'bg-gray-500/20 text-gray-300',
  VOLATILE: 'bg-red-500/20 text-red-300',
  QUIET: 'bg-green-500/20 text-green-300',
};

// ──────────────────────────────────────────────────────────────
// ONBOARDING STEP 0 — Welcome
// ──────────────────────────────────────────────────────────────
function OnboardingWelcome() {
  const setStep = useAppStore((s) => s.setOnboardingStep);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
        className="glass-card max-w-lg w-full rounded-2xl p-8 text-center space-y-6">
        <div className="mx-auto flex size-20 items-center justify-center rounded-2xl bg-primary/10">
          <CandlestickChart className="size-10 text-profit" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight gradient-text">TradeMentor Pro</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          Institutional-grade crypto futures trading engine with AI-powered signals, real-time risk management, and advanced charting.
        </p>
        <div className="grid grid-cols-2 gap-3 pt-2 text-sm">
          {[
            { icon: <Activity className="size-5 text-profit" />, title: 'Live Engine', desc: 'Real-time analysis' },
            { icon: <Shield className="size-5 text-blue-400" />, title: 'Risk Guard', desc: 'Auto kill-switch' },
            { icon: <Brain className="size-5 text-purple-400" />, title: '4 Strategies', desc: 'Trend, MR, BO, SMC' },
            { icon: <BarChart2 className="size-5 text-orange-400" />, title: 'Pro Charts', desc: 'Candlestick + OB' },
          ].map((f) => (
            <div key={f.title} className="flex items-start gap-2 rounded-lg bg-surface p-3 text-left">
              <div className="shrink-0">{f.icon}</div>
              <div><div className="font-semibold">{f.title}</div><div className="text-xs text-muted-foreground">{f.desc}</div></div>
            </div>
          ))}
        </div>
        <Button size="lg" className="mt-4 w-full text-base font-semibold" onClick={() => setStep(1)}>
          Get Started <ArrowRight className="ml-2 size-5" />
        </Button>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ONBOARDING STEP 1 — Account Setup
// ──────────────────────────────────────────────────────────────
function OnboardingSetup() {
  const { onboardingData, setOnboardingData, setOnboardingStep } = useAppStore();
  const [form, setForm] = useState({
    accountBalance: onboardingData.accountBalance || 1000,
    targetBalance: onboardingData.targetBalance || 5000,
    riskPerTrade: onboardingData.riskPerTrade || 1,
    traderPersonality: onboardingData.traderPersonality || '',
  });
  const upd = (k: keyof typeof form, v: number | string) => setForm((p) => ({ ...p, [k]: v }));
  const canContinue = form.accountBalance > 0 && form.targetBalance > form.accountBalance && form.riskPerTrade > 0 && form.traderPersonality;

  const personalities = [
    { id: 'conservative', label: 'Conservative', icon: Shield, desc: 'Capital preservation first' },
    { id: 'day_trader', label: 'Day Trader', icon: Zap, desc: 'Intraday, multiple entries' },
    { id: 'swing', label: 'Swing Trader', icon: Waves, desc: 'Hold for days/weeks' },
    { id: 'aggressive', label: 'Aggressive', icon: Flame, desc: 'High risk, high reward' },
    { id: 'smc', label: 'SMC Trader', icon: Brain, desc: 'Institutional concepts' },
    { id: 'risk_manager', label: 'Risk Manager', icon: ShieldCheck, desc: 'Mathematical approach' },
  ];

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="glass-card max-w-md w-full rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-2xl font-bold">Account Setup</h2>
          <p className="text-muted-foreground mt-1">Configure your trading parameters.</p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><DollarSign className="size-4 text-profit" /> Starting Balance (USDT)</Label>
            <Input type="number" value={form.accountBalance} onChange={(e) => upd('accountBalance', parseFloat(e.target.value) || 0)} min={1} className="bg-surface font-mono" />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><Target className="size-4 text-warning" /> Target Balance (USDT)</Label>
            <Input type="number" value={form.targetBalance} onChange={(e) => upd('targetBalance', parseFloat(e.target.value) || 0)} min={1} className="bg-surface font-mono" />
          </div>
          <div className="space-y-2">
            <Label className="flex justify-between">Risk Per Trade <span className="text-profit font-bold font-mono">{form.riskPerTrade}%</span></Label>
            <Slider value={[form.riskPerTrade]} min={0.5} max={5} step={0.5} onValueChange={([v]) => upd('riskPerTrade', v)} />
          </div>
          <div className="space-y-2">
            <Label>Trading Personality</Label>
            <div className="grid grid-cols-2 gap-2">
              {personalities.map((p) => {
                const Icon = p.icon;
                const active = form.traderPersonality === p.id;
                return (
                  <button key={p.id} onClick={() => upd('traderPersonality', p.id)}
                    className={`flex items-center gap-2 rounded-lg p-3 text-left text-sm border transition-all ${active ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface hover:bg-surface-hover text-muted-foreground'}`}>
                    <Icon className="size-4 shrink-0" />
                    <div><div className="font-medium">{p.label}</div><div className="text-xs opacity-70">{p.desc}</div></div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setOnboardingStep(0)}><ArrowLeft className="mr-2 size-4" /> Back</Button>
          <Button className="flex-1" disabled={!canContinue} onClick={() => {
            setOnboardingData(form);
            setOnboardingStep(2);
          }}>Continue <ArrowRight className="ml-2 size-4" /></Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ONBOARDING STEP 2 — Launch
// ──────────────────────────────────────────────────────────────
function OnboardingLaunch() {
  const { onboardingData, setProfile } = useAppStore();
  const [loading, setLoading] = useState(false);
  const balance = onboardingData.accountBalance || 1000;
  const target = onboardingData.targetBalance || 5000;
  const risk = onboardingData.riskPerTrade || 1;

  const handleLaunch = async () => {
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    const profile = {
      accountBalance: balance,
      targetBalance: target,
      timelineDays: 90,
      riskPerTrade: risk,
      maxTotalLoss: 15,
      tradesPerDay: 5,
      tradingStyle: 'day_trading',
      experienceLevel: 'intermediate',
      exchange: 'binance',
      leverage: 3,
      emotionalTolerance: 'moderate',
      traderPersonality: onboardingData.traderPersonality || 'risk_manager',
      preferredCoins: '["BTCUSDT","ETHUSDT","SOLUSDT"]',
      onboardingComplete: true,
      currentBalance: balance,
    };
    setProfile(profile as any);
    toast.success('Trading engine initialized!');
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
        className="glass-card max-w-md w-full rounded-2xl p-6 space-y-5">
        <div className="text-center">
          <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-profit/10 mb-3">
            <CheckCircle2 className="size-9 text-profit" />
          </div>
          <h2 className="text-2xl font-bold">Ready to Trade</h2>
          <p className="text-muted-foreground mt-1">Your engine is configured. Review and launch.</p>
        </div>
        <div className="space-y-2 text-sm">
          {[
            ['Balance', fmtK(balance)],
            ['Target', fmtK(target)],
            ['Return Needed', `${(((target - balance) / balance) * 100).toFixed(1)}%`],
            ['Risk / Trade', `${risk}%`],
            ['Personality', onboardingData.traderPersonality?.replace('_', ' ') || '—'],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between bg-surface rounded-lg px-4 py-2.5">
              <span className="text-muted-foreground">{k}</span>
              <span className="font-semibold font-mono">{v}</span>
            </div>
          ))}
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => useAppStore.getState().setOnboardingStep(1)}>
            <ArrowLeft className="mr-2 size-4" /> Edit
          </Button>
          <Button className="flex-1" disabled={loading} onClick={handleLaunch}>
            {loading ? <RefreshCw className="mr-2 size-4 animate-spin" /> : <Play className="mr-2 size-4" />}
            Launch Engine
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ONBOARDING WRAPPER
// ──────────────────────────────────────────────────────────────
function OnboardingWizard() {
  const step = useAppStore((s) => s.onboardingStep);
  return (
    <AnimatePresence mode="wait">
      {step === 0 && <OnboardingWelcome key="s0" />}
      {step === 1 && <OnboardingSetup key="s1" />}
      {step === 2 && <OnboardingLaunch key="s2" />}
    </AnimatePresence>
  );
}

// ──────────────────────────────────────────────────────────────
// CHART HELPERS
// ──────────────────────────────────────────────────────────────
function computeEmaArray(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  if (data.length < period) return data.map(() => null);
  const k = 2 / (period + 1);
  let prev = 0;
  for (let i = 0; i < period; i++) prev += data[i];
  prev /= period;
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); }
    else if (i === period - 1) { result.push(prev); }
    else { prev = data[i] * k + prev * (1 - k); result.push(prev); }
  }
  return result;
}

function computeBBArray(closes: number[], period: number, mult: number) {
  const upper: (number | null)[] = [], middle: (number | null)[] = [], lower: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) { upper.push(null); middle.push(null); lower.push(null); continue; }
    const sl = closes.slice(i - period + 1, i + 1);
    const mean = sl.reduce((s, v) => s + v, 0) / period;
    let variance = 0;
    for (const v of sl) variance += (v - mean) ** 2;
    const std = Math.sqrt(variance / period);
    upper.push(mean + mult * std); middle.push(mean); lower.push(mean - mult * std);
  }
  return { upper, middle, lower };
}

function niceScale(min: number, max: number, targetTicks: number): number[] {
  const range = max - min || 1;
  const rough = range / targetTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const residual = rough / mag;
  const step = residual <= 1.5 ? mag : residual <= 3 ? 2 * mag : residual <= 7 ? 5 * mag : 10 * mag;
  const ticks: number[] = [];
  let tick = Math.ceil(min / step) * step;
  while (tick <= max) { ticks.push(tick); tick += step; }
  return ticks;
}

// ──────────────────────────────────────────────────────────────
// SVG CANDLESTICK CHART (proper OHLCV rendering)
// ──────────────────────────────────────────────────────────────
function CandlestickChartPanel({ candles, indicators, showEMA, showBollinger, showVolume }: {
  candles: Candle[];
  indicators: any;
  showEMA: boolean;
  showBollinger: boolean;
  showVolume: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 800, h: 400 });
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) setDims({ w: Math.round(width), h: Math.round(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const dc = useMemo(() => candles.slice(-80), [candles]);

  // Per-candle indicator arrays
  const { ema9s, ema21s, ema50s, bbU, bbM, bbL } = useMemo(() => {
    if (dc.length < 50) return { ema9s: [] as (number|null)[], ema21s: [] as (number|null)[], ema50s: [] as (number|null)[], bbU: [] as (number|null)[], bbM: [] as (number|null)[], bbL: [] as (number|null)[] };
    const closes = dc.map(c => c.close);
    const bb = computeBBArray(closes, 20, 2);
    return {
      ema9s: computeEmaArray(closes, 9),
      ema21s: computeEmaArray(closes, 21),
      ema50s: computeEmaArray(closes, 50),
      bbU: bb.upper, bbM: bb.middle, bbL: bb.lower,
    };
  }, [dc]);

  // Layout
  const mg = { t: 10, r: 62, b: showVolume ? 30 : 24, l: 8 };
  const volH = showVolume ? 55 : 0;
  const priceH = dims.h - mg.t - mg.b - volH - 4;
  const cW = dims.w - mg.l - mg.r;
  const cLen = dc.length;

  // Price & volume range (safe for empty arrays)
  const pMin = cLen > 0 ? Math.min(...dc.map(c => c.low)) * 0.9995 : 0;
  const pMax = cLen > 0 ? Math.max(...dc.map(c => c.high)) * 1.0005 : 1;
  const pRange = pMax - pMin || 1;
  const vMax = cLen > 0 ? Math.max(...dc.map(c => c.volume)) || 1 : 1;

  // Scale functions
  const yP = useCallback((p: number) => mg.t + priceH * (1 - (p - pMin) / pRange), [mg.t, priceH, pMin, pRange]);
  const xI = useCallback((i: number) => cLen <= 1 ? mg.l + cW / 2 : mg.l + (i / (cLen - 1)) * cW, [mg.l, cW, cLen]);
  const yV = useCallback((v: number) => mg.t + priceH + 4 + volH * (1 - v / vMax), [mg.t, priceH, volH, vMax]);

  // Candle geometry (safe for empty arrays)
  const candleW = cLen > 0 ? Math.max(1, (cW / cLen) * 0.65) : 1;
  const halfW = candleW / 2;

  // Y-axis ticks
  const yTicks = useMemo(() => niceScale(pMin, pMax, 6), [pMin, pMax]);

  // X-axis time labels
  const xLabels = useMemo(() => {
    if (cLen === 0) return [];
    const labels: { i: number; label: string }[] = [];
    const interval = Math.max(1, Math.floor(cLen / 8));
    for (let i = 0; i < cLen; i += interval) labels.push({ i, label: fmtTime(dc[i].time) });
    if (labels[labels.length - 1]?.i !== cLen - 1) labels.push({ i: cLen - 1, label: fmtTime(dc[cLen - 1].time) });
    return labels;
  }, [dc, cLen]);

  // SVG path builder for indicator lines
  const buildPath = useCallback((arr: (number | null)[]) => {
    const pts: string[] = [];
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] != null) pts.push(`${xI(i)},${yP(arr[i]!)}`);
    }
    return pts.length > 0 ? `M${pts.join('L')}` : '';
  }, [xI, yP]);

  const ema9Path = showEMA ? buildPath(ema9s) : '';
  const ema21Path = showEMA ? buildPath(ema21s) : '';
  const ema50Path = showEMA ? buildPath(ema50s) : '';
  const bbUpPath = showBollinger ? buildPath(bbU) : '';
  const bbMidPath = showBollinger ? buildPath(bbM) : '';
  const bbLoPath = showBollinger ? buildPath(bbL) : '';

  // BB fill polygon
  const bbFill = useMemo(() => {
    if (!showBollinger || bbU.length < 2) return '';
    const upPts: string[] = [], loPts: string[] = [];
    for (let i = 0; i < bbU.length; i++) {
      if (bbU[i] != null && bbL[i] != null) { upPts.push(`${xI(i)},${yP(bbU[i]!)}`); loPts.push(`${xI(i)},${yP(bbL[i]!)}`); }
    }
    return upPts.length > 1 ? `M${upPts.join('L')}L${loPts.reverse().join('L')}Z` : '';
  }, [showBollinger, bbU, bbL, xI, yP]);

  const hoveredCandle = hoverIdx != null && hoverIdx < cLen ? dc[hoverIdx] : null;

  if (dc.length < 2 || cW < 10) {
    return <div className="flex items-center justify-center h-[400px]"><Skeleton className="h-full w-full" /></div>;
  }

  return (
    <div ref={containerRef} className="relative w-full" style={{ height: showVolume ? 380 : 320 }}>
      <svg width={dims.w} height={dims.h} className="select-none overflow-hidden">
        {/* Horizontal grid */}
        {yTicks.map(price => (
          <line key={price} x1={mg.l} y1={yP(price)} x2={dims.w - mg.r} y2={yP(price)}
            stroke="oklch(1 0 0 / 6%)" strokeDasharray="3 3" />
        ))}

        {/* Volume separator */}
        {showVolume && <line x1={mg.l} y1={mg.t + priceH + 2} x2={dims.w - mg.r} y2={mg.t + priceH + 2}
          stroke="oklch(1 0 0 / 10%)" />}

        {/* Bollinger fill */}
        {bbFill && <path d={bbFill} fill="oklch(0.63 0.01 260 / 5%)" />}

        {/* BB lines */}
        {bbUpPath && <path d={bbUpPath} fill="none" stroke="oklch(0.63 0.01 260)" strokeWidth={0.7} strokeDasharray="4 2" />}
        {bbMidPath && <path d={bbMidPath} fill="none" stroke="oklch(0.63 0.01 260)" strokeWidth={0.5} strokeDasharray="2 2" />}
        {bbLoPath && <path d={bbLoPath} fill="none" stroke="oklch(0.63 0.01 260)" strokeWidth={0.7} strokeDasharray="4 2" />}

        {/* EMA lines */}
        {ema9Path && <path d={ema9Path} fill="none" stroke="oklch(0.77 0.15 70)" strokeWidth={1} />}
        {ema21Path && <path d={ema21Path} fill="none" stroke="oklch(0.7 0.15 250)" strokeWidth={1} />}
        {ema50Path && <path d={ema50Path} fill="none" stroke="oklch(0.65 0.22 25)" strokeWidth={1} />}

        {/* Candles: wicks + bodies */}
        {dc.map((c, i) => {
          const bull = c.close >= c.open;
          const x = xI(i);
          const color = bull ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)';
          const bodyTop = yP(Math.max(c.open, c.close));
          const bodyBot = yP(Math.min(c.open, c.close));
          const bH = Math.max(bodyBot - bodyTop, 0.5);
          return (
            <g key={i}>
              <line x1={x} y1={yP(c.high)} x2={x} y2={yP(c.low)} stroke={color} strokeWidth={1} />
              <rect x={x - halfW} y={bodyTop} width={candleW} height={bH} fill={color} rx={0.5} />
            </g>
          );
        })}

        {/* Volume bars */}
        {showVolume && dc.map((c, i) => {
          const x = xI(i);
          const bull = c.close >= c.open;
          const vTop = yV(c.volume);
          const vBot = mg.t + priceH + 4 + volH;
          const vH = Math.max(vBot - vTop, 0.5);
          return (
            <rect key={`v${i}`} x={x - halfW} y={vTop} width={candleW} height={vH}
              fill={bull ? 'oklch(0.72 0.19 165 / 40%)' : 'oklch(0.65 0.22 25 / 40%)'} />
          );
        })}

        {/* Crosshair */}
        {hoveredCandle && hoverIdx != null && (
          <>
            <line x1={xI(hoverIdx)} y1={mg.t} x2={xI(hoverIdx)} y2={mg.t + priceH}
              stroke="oklch(1 0 0 / 15%)" strokeWidth={1} pointerEvents="none" />
            <line x1={mg.l} y1={yP(hoveredCandle.close)} x2={dims.w - mg.r} y2={yP(hoveredCandle.close)}
              stroke="oklch(1 0 0 / 15%)" strokeWidth={1} pointerEvents="none" />
            {/* Price tag on Y axis */}
            <rect x={dims.w - mg.r + 1} y={yP(hoveredCandle.close) - 10} width={mg.r - 3} height={20} rx={3}
              fill="oklch(0.55 0.15 250)" />
            <text x={dims.w - mg.r + (mg.r - 1) / 2} y={yP(hoveredCandle.close) + 1}
              fill="white" fontSize={10} textAnchor="middle" dominantBaseline="middle" fontFamily="monospace">
              {fmt(hoveredCandle.close, hoveredCandle.close > 100 ? 1 : 3)}
            </text>
          </>
        )}

        {/* Y-axis labels */}
        {yTicks.map(price => (
          <text key={price} x={dims.w - mg.r + 4} y={yP(price)} fill="oklch(0.63 0.01 260)" fontSize={10}
            dominantBaseline="middle" fontFamily="monospace">
            {fmt(price, price > 100 ? 0 : 2)}
          </text>
        ))}

        {/* X-axis time labels */}
        {xLabels.map(({ i, label }) => (
          <text key={i} x={xI(i)} y={dims.h - 6} fill="oklch(0.63 0.01 260)" fontSize={9} textAnchor="middle">
            {label}
          </text>
        ))}

        {/* Invisible hover capture area */}
        <rect x={mg.l} y={mg.t} width={cW} height={priceH + volH + 4} fill="transparent"
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const mx = e.clientX - rect.left;
            const idx = Math.round(((mx - mg.l) / cW) * (cLen - 1));
            if (idx >= 0 && idx < cLen) setHoverIdx(idx);
          }}
          onMouseLeave={() => setHoverIdx(null)} />
      </svg>

      {/* OHLCV Tooltip overlay */}
      {hoveredCandle && (
        <div className="absolute top-2 left-2 z-10 bg-[oklch(0.12_0.005_260/95%)] border border-[oklch(1_0_0/8%)] rounded-lg px-3 py-2 text-xs font-mono pointer-events-none backdrop-blur-sm">
          <div className="text-[oklch(0.93_0.01_260)] mb-1">{fmtTime(hoveredCandle.time)}</div>
          <div className="flex gap-3">
            <span>O <span className="text-foreground">{fmt(hoveredCandle.open, hoveredCandle.open > 100 ? 1 : 3)}</span></span>
            <span>H <span className="text-profit">{fmt(hoveredCandle.high, hoveredCandle.high > 100 ? 1 : 3)}</span></span>
            <span>L <span className="text-loss">{fmt(hoveredCandle.low, hoveredCandle.low > 100 ? 1 : 3)}</span></span>
            <span>C <span className="text-foreground">{fmt(hoveredCandle.close, hoveredCandle.close > 100 ? 1 : 3)}</span></span>
          </div>
          <div className="text-[oklch(0.63_0.01_260)] mt-0.5">Vol: {fmtVolume(hoveredCandle.volume)}</div>
        </div>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ORDER BOOK
// ──────────────────────────────────────────────────────────────
function OrderBookPanel({ bids, asks, currentPrice }: { bids: OrderBookLevel[]; asks: OrderBookLevel[]; currentPrice: number }) {
  const maxTotal = Math.max(
    bids.reduce((m, b) => Math.max(m, b.total), 0),
    asks.reduce((m, a) => Math.max(m, a.total), 0),
    1,
  );

  return (
    <div className="text-xs font-mono space-y-0.5">
      <div className="flex justify-between text-[10px] text-muted-foreground px-2 py-1 border-b border-border mb-1">
        <span>Price</span><span>Amount</span><span>Total</span>
      </div>
      {/* Asks (reversed) */}
      <div className="space-y-px">
        {asks.slice().reverse().slice(0, 10).map((a, i) => (
          <div key={i} className="flex items-center relative px-2 py-0.5 hover:bg-surface-hover">
            <div className="absolute right-0 top-0 bottom-0 bg-loss/10" style={{ width: `${(a.total / maxTotal) * 100}%` }} />
            <span className="flex-1 text-loss relative z-10">{fmt(a.price, a.price > 100 ? 1 : 3)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(a.amount, 4)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(a.total, 2)}</span>
          </div>
        ))}
      </div>
      {/* Spread */}
      <div className="flex items-center justify-center gap-2 py-1.5 border-y border-border">
        <span className={`text-sm font-bold ${currentPrice > 0 ? 'text-profit' : 'text-foreground'}`}>{fmt(currentPrice, currentPrice > 100 ? 1 : 3)}</span>
        <span className="text-[10px] text-muted-foreground">USD</span>
      </div>
      {/* Bids */}
      <div className="space-y-px">
        {bids.slice(0, 10).map((b, i) => (
          <div key={i} className="flex items-center relative px-2 py-0.5 hover:bg-surface-hover">
            <div className="absolute right-0 top-0 bottom-0 bg-profit/10" style={{ width: `${(b.total / maxTotal) * 100}%` }} />
            <span className="flex-1 text-profit relative z-10">{fmt(b.price, b.price > 100 ? 1 : 3)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(b.amount, 4)}</span>
            <span className="w-16 text-right text-muted-foreground relative z-10">{fmt(b.total, 2)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// INDICATOR GRID
// ──────────────────────────────────────────────────────────────
function IndicatorGrid({ indicators }: { indicators: any }) {
  if (!indicators) return <Skeleton className="h-20 w-full" />;
  const items = [
    { label: 'RSI(14)', value: fmt(indicators.rsi14, 1), warn: indicators.rsi14 > 70 || indicators.rsi14 < 30 },
    { label: 'MACD', value: fmt(indicators.macdHistogram, 2), warn: false },
    { label: 'ADX', value: fmt(indicators.adx, 1), warn: indicators.adx > 40 },
    { label: 'ATR(14)', value: fmt(indicators.atr14, 2), warn: false },
    { label: 'EMA 9', value: fmt(indicators.ema9, 1), warn: false },
    { label: 'EMA 21', value: fmt(indicators.ema21, 1), warn: false },
    { label: 'Stoch %K', value: fmt(indicators.stochasticK, 1), warn: indicators.stochasticK > 80 || indicators.stochasticK < 20 },
    { label: 'CCI', value: fmt(indicators.cci, 0), warn: Math.abs(indicators.cci) > 200 },
    { label: 'MFI', value: fmt(indicators.mfi, 1), warn: indicators.mfi > 80 || indicators.mfi < 20 },
    { label: 'BB %B', value: fmt(indicators.bollingerPctB, 3), warn: indicators.bollingerPctB > 0.9 || indicators.bollingerPctB < 0.1 },
    { label: 'VWAP', value: fmt(indicators.vwap, 1), warn: false },
    { label: 'OBV', value: fmtVolume(indicators.obv), warn: false },
  ];
  return (
    <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
      {items.map((it) => (
        <div key={it.label} className={`rounded-md px-2 py-1.5 text-center ${it.warn ? 'bg-warning/10 border border-warning/20' : 'bg-surface'}`}>
          <div className="text-[10px] text-muted-foreground">{it.label}</div>
          <div className={`text-xs font-mono font-semibold ${it.warn ? 'text-warning' : 'text-foreground'}`}>{it.value}</div>
        </div>
      ))}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// CHART TAB
// ──────────────────────────────────────────────────────────────
function ChartTab() {
  const candles = useAppStore((s) => s.candles);
  const indicators = useAppStore((s) => s.indicators);
  const currentPrice = useAppStore((s) => s.currentPrice);
  const priceChange24h = useAppStore((s) => s.priceChange24h);
  const orderBookBids = useAppStore((s) => s.orderBookBids);
  const orderBookAsks = useAppStore((s) => s.orderBookAsks);
  const [showEMA, setShowEMA] = useState(true);
  const [showBB, setShowBB] = useState(false);
  const [showVol, setShowVol] = useState(true);

  return (
    <div className="flex flex-col lg:flex-row gap-3 h-full">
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
            <button onClick={() => setShowEMA(!showEMA)} className={`px-2 py-1 rounded border transition-colors ${showEMA ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}>EMA</button>
            <button onClick={() => setShowBB(!showBB)} className={`px-2 py-1 rounded border transition-colors ${showBB ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}>BB</button>
            <button onClick={() => setShowVol(!showVol)} className={`px-2 py-1 rounded border transition-colors ${showVol ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}>VOL</button>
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
      {/* Order book sidebar */}
      <div className="w-full lg:w-72 shrink-0">
        <Card className="bg-surface border-border h-full">
          <CardHeader className="p-3 pb-2">
            <CardTitle className="text-xs font-semibold flex items-center gap-2"><BarChart3 className="size-3.5" /> Order Book</CardTitle>
          </CardHeader>
          <CardContent className="p-2 pt-0">
            <OrderBookPanel bids={orderBookBids} asks={orderBookAsks} currentPrice={currentPrice} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// SIGNALS TAB
// ──────────────────────────────────────────────────────────────
function SignalsTab() {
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
              className={`px-2.5 py-1 rounded text-xs font-medium transition-colors border ${selectedStrategy === k ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground'}`}>
              {k === 'all' ? 'All' : STRATEGY_LABELS[k]?.label?.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-surface border-border">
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
                <Card className={`bg-surface border-border ${sig.direction === 'LONG' ? 'hover:border-profit/30' : 'hover:border-loss/30'} transition-colors`}>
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

// ──────────────────────────────────────────────────────────────
// RISK TAB
// ──────────────────────────────────────────────────────────────
function RiskTab() {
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

  const pnlCard = (label: string, value: number, sub: string) => (
    <div className="rounded-lg bg-surface p-3 space-y-1">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`text-lg font-bold font-mono ${value >= 0 ? 'text-profit' : 'text-loss'}`}>
        {value >= 0 ? '+' : ''}{fmt(value)}
      </div>
      <div className="text-xs text-muted-foreground">{sub}</div>
    </div>
  );

  const metricBox = (label: string, value: string, color?: string) => (
    <div className="rounded-lg bg-surface p-3 space-y-1">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className={`text-sm font-bold font-mono ${color || 'text-foreground'}`}>{value}</div>
    </div>
  );

  return (
    <div className="space-y-4 h-full overflow-auto">
      {/* Kill switch panel */}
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

      {/* P&L row */}
      <div className="grid grid-cols-3 gap-3">
        {pnlCard('Daily P&L', risk.dailyPnl, fmtPct(risk.dailyPnlPercent))}
        {pnlCard('Weekly P&L', risk.weeklyPnl, fmtPct((risk.weeklyPnl / (profile?.currentBalance || 10000)) * 100))}
        {pnlCard('Monthly P&L', risk.monthlyPnl, fmtPct((risk.monthlyPnl / (profile?.currentBalance || 10000)) * 100))}
      </div>

      {/* Drawdown + Risk Budget */}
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

      {/* Ratios + Metrics grid */}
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

// ──────────────────────────────────────────────────────────────
// PERFORMANCE TAB
// ──────────────────────────────────────────────────────────────
function PerformanceTab() {
  const performance = useAppStore((s) => s.performance);
  if (!performance) return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading performance data...</div>;

  const metricBox = (label: string, value: string, color?: string) => (
    <div className="rounded-md bg-surface px-3 py-2 space-y-0.5">
      <div className="text-[10px] text-muted-foreground">{label}</div>
      <div className={`text-xs font-bold font-mono ${color || 'text-foreground'}`}>{value}</div>
    </div>
  );

  return (
    <div className="space-y-4 h-full overflow-auto">
      {/* Equity curve */}
      <Card className="bg-surface border-border">
        <CardHeader className="p-3 pb-1">
          <CardTitle className="text-xs font-semibold flex items-center gap-1.5"><LineChart className="size-3.5" /> Equity Curve</CardTitle>
        </CardHeader>
        <CardContent className="p-2 pt-0">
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
        </CardContent>
      </Card>

      {/* Daily P&L + Weekly Returns */}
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

      {/* Metrics grid */}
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

// ──────────────────────────────────────────────────────────────
// JOURNAL TAB
// ──────────────────────────────────────────────────────────────
function JournalTab() {
  const trades = useAppStore((s) => s.trades);
  const [filterStrategy, setFilterStrategy] = useState('all');
  const [filterDir, setFilterDir] = useState('all');
  const [sortField, setSortField] = useState<'date' | 'pnl'>('date');
  const [sortAsc, setSortAsc] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = [...trades];
    if (filterStrategy !== 'all') list = list.filter((t) => t.strategy === filterStrategy);
    if (filterDir !== 'all') list = list.filter((t) => t.direction === filterDir);
    list.sort((a, b) => {
      const va = sortField === 'date' ? new Date(a.createdAt).getTime() : a.pnl;
      const vb = sortField === 'date' ? new Date(b.createdAt).getTime() : b.pnl;
      return sortAsc ? va - vb : vb - va;
    });
    return list;
  }, [trades, filterStrategy, filterDir, sortField, sortAsc]);

  return (
    <div className="space-y-3 h-full overflow-auto">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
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
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded bg-surface border border-border">
          {sortAsc ? <SortAsc className="size-3" /> : <SortDesc className="size-3" />} Sort P&L {sortField === 'pnl' && (sortAsc ? '↑' : '↓')}
        </button>
        <button onClick={() => { setSortField('date'); setSortAsc(!sortAsc); }}
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded bg-surface border border-border">
          <History className="size-3" /> Sort Date {sortField === 'date' && (sortAsc ? '↑' : '↓')}
        </button>
        <span className="text-xs text-muted-foreground ml-auto">{filtered.length} trades</span>
      </div>

      {filtered.length === 0 ? (
        <Card className="bg-surface border-border">
          <CardContent className="p-8 text-center text-muted-foreground">
            <BookOpen className="mx-auto size-10 mb-3 opacity-30" />
            <p className="font-medium">No trades yet</p>
            <p className="text-sm mt-1">Trades will appear here once the engine executes.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {filtered.map((trade) => {
            const isExpanded = expandedId === trade.id;
            const meta = STRATEGY_LABELS[trade.strategy] || { label: trade.strategy, color: 'text-foreground', icon: <Signal className="size-4" /> };
            return (
              <Card key={trade.id} className={`bg-surface border-border ${trade.pnl >= 0 ? 'hover:border-profit/20' : 'hover:border-loss/20'} transition-colors`}>
                <CardContent className="p-3">
                  <div className="flex items-center justify-between cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : trade.id)}>
                    <div className="flex items-center gap-2.5">
                      <span className={meta.color}>{meta.icon}</span>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-semibold">
                          {trade.symbol}
                          <Badge variant={trade.direction === 'LONG' ? 'default' : 'destructive'} className="text-[10px] px-1.5 py-0">{trade.direction}</Badge>
                          <Badge className={`${QUALITY_COLORS[trade.quality] || ''} text-[10px] px-1.5 py-0 border`}>{trade.quality}</Badge>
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

// ──────────────────────────────────────────────────────────────
// TERMINAL HEADER
// ──────────────────────────────────────────────────────────────
function TerminalHeader() {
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
      {/* Mobile menu */}
      <Button variant="ghost" size="icon" className="shrink-0 lg:hidden" onClick={() => setSidebarOpen(!sidebarOpen)}>
        <Menu className="size-4" />
      </Button>
      {/* Logo */}
      <div className="flex items-center gap-1.5 shrink-0">
        <CandlestickChart className="size-5 text-profit" />
        <span className="font-bold text-sm gradient-text hidden sm:inline">TradeEngine Pro</span>
      </div>
      <Separator orientation="vertical" className="h-5 mx-1 hidden sm:block" />
      {/* Symbol selector */}
      <div className="flex gap-1 shrink-0">
        {SYMBOLS.map((sym) => (
          <button key={sym} onClick={() => setSelectedSymbol(sym)}
            className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${selectedSymbol === sym ? 'bg-primary/15 text-primary border border-primary/30' : 'text-muted-foreground hover:text-foreground hover:bg-surface-hover border border-transparent'}`}>
            {sym.replace('USDT', '')}
          </button>
        ))}
      </div>
      <Separator orientation="vertical" className="h-5 mx-1 hidden sm:block" />
      {/* Timeframe selector */}
      <div className="flex gap-0.5 shrink-0">
        {TIMEFRAMES.map((tf) => (
          <button key={tf} onClick={() => setSelectedTimeframe(tf)}
            className={`px-2 py-1 rounded text-xs font-medium transition-colors ${selectedTimeframe === tf ? 'bg-primary/15 text-primary' : 'text-muted-foreground hover:text-foreground'}`}>
            {tf}
          </button>
        ))}
      </div>
      {/* Spacer */}
      <div className="flex-1" />
      {/* Engine status */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="flex items-center gap-1.5 text-xs">
          <span className={`size-2 rounded-full ${engine.status === 'RUNNING' ? 'bg-profit animate-pulse' : engine.status === 'PAUSED' ? 'bg-warning' : 'bg-loss'}`} />
          <span className="hidden sm:inline text-muted-foreground">{engine.status}</span>
        </div>
        {engine.latency > 0 && <span className="text-[10px] text-muted-foreground font-mono hidden md:inline">{engine.latency}ms</span>}
      </div>
      <Separator orientation="vertical" className="h-5 mx-1" />
      {/* Settings */}
      <Button variant="ghost" size="icon" className="size-8" onClick={() => setView('settings')}>
        <Settings className="size-4 text-muted-foreground" />
      </Button>
    </header>
  );
}

// ──────────────────────────────────────────────────────────────
// TERMINAL TAB BAR
// ──────────────────────────────────────────────────────────────
function TerminalTabBar() {
  const terminalTab = useAppStore((s) => s.terminalTab);
  const setTerminalTab = useAppStore((s) => s.setTerminalTab);

  const tabs: { id: typeof terminalTab; label: string; icon: React.ReactNode }[] = [
    { id: 'chart', label: 'Chart', icon: <BarChart3 className="size-3.5" /> },
    { id: 'signals', label: 'Signals', icon: <Radio className="size-3.5" /> },
    { id: 'risk', label: 'Risk', icon: <Shield className="size-3.5" /> },
    { id: 'performance', label: 'Perf', icon: <PieChart className="size-3.5" /> },
    { id: 'journal', label: 'Journal', icon: <BookOpen className="size-3.5" /> },
  ];

  return (
    <div className="flex items-center gap-0.5 px-3 py-1.5 border-b border-border bg-background/50 overflow-x-auto shrink-0">
      {tabs.map((t) => (
        <button key={t.id} onClick={() => setTerminalTab(t.id)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-t text-xs font-medium transition-colors whitespace-nowrap ${
            terminalTab === t.id ? 'bg-surface text-primary border-t-2 border-primary' : 'text-muted-foreground hover:text-foreground'
          }`}>
          {t.icon} {t.label}
        </button>
      ))}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// TRADING TERMINAL (MAIN VIEW)
// ──────────────────────────────────────────────────────────────
function TradingTerminal() {
  const terminalTab = useAppStore((s) => s.terminalTab);
  const selectedSymbol = useAppStore((s) => s.selectedSymbol);
  const selectedTimeframe = useAppStore((s) => s.selectedTimeframe);
  const setCandles = useAppStore((s) => s.setCandles);
  const setCurrentPrice = useAppStore((s) => s.setCurrentPrice);
  const setPriceChange24h = useAppStore((s) => s.setPriceChange24h);
  const setIndicators = useAppStore((s) => s.setIndicators);
  const setOrderBook = useAppStore((s) => s.setOrderBook);
  const setSignals = useAppStore((s) => s.setSignals);
  const setRisk = useAppStore((s) => s.setRisk);
  const setPerformance = useAppStore((s) => s.setPerformance);
  const setEngine = useAppStore((s) => s.setEngine);
  const setHigh24h = useAppStore((s) => s.setHigh24h);
  const setLow24h = useAppStore((s) => s.setLow24h);
  const setVolume24h = useAppStore((s) => s.setVolume24h);
  const candles = useAppStore((s) => s.candles);
  const [lastFetch, setLastFetch] = useState(0);
  const mountedRef = useRef(true);

  // Initial data fetch
  const fetchMarketData = useCallback(async () => {
    try {
      const res = await fetch(`/api/engine/market-data?symbol=${selectedSymbol}&timeframe=${selectedTimeframe}&count=200`);
      if (!res.ok) return;
      const data = await res.json();
      if (!mountedRef.current) return;
      if (data.candles) setCandles(data.candles);
      if (data.currentPrice) setCurrentPrice(data.currentPrice);
      if (data.change24h !== undefined) setPriceChange24h(data.change24h);
      if (data.indicators) setIndicators(data.indicators);
      if (data.orderBook) setOrderBook(data.orderBook.bids, data.orderBook.asks);
      if (data.high24h !== undefined) setHigh24h(data.high24h);
      if (data.low24h !== undefined) setLow24h(data.low24h);
      if (data.volume24h !== undefined) setVolume24h(data.volume24h);
      setLastFetch(Date.now());
    } catch (err) { console.error('[fetch]', err); }
  }, [selectedSymbol, selectedTimeframe, setCandles, setCurrentPrice, setPriceChange24h, setIndicators, setOrderBook, setHigh24h, setLow24h, setVolume24h]);

  const fetchRisk = useCallback(async () => {
    try {
      const res = await fetch('/api/engine/risk');
      if (!res.ok) return;
      const data = await res.json();
      if (mountedRef.current) setRisk(data);
    } catch (err) { console.error('[fetch]', err); }
  }, [setRisk]);

  const fetchPerformance = useCallback(async () => {
    try {
      const res = await fetch('/api/engine/performance');
      if (!res.ok) return;
      const data = await res.json();
      if (mountedRef.current) setPerformance(data);
    } catch (err) { console.error('[fetch]', err); }
  }, [setPerformance]);

  const fetchStrategies = useCallback(async () => {
    try {
      const res = await fetch(`/api/engine/strategies?symbol=${selectedSymbol}&timeframe=${selectedTimeframe}`);
      if (!res.ok) return;
      const data = await res.json();
      if (mountedRef.current) {
        if (data.signals) setSignals(data.signals);
      }
    } catch (err) { console.error('[fetch]', err); }
  }, [selectedSymbol, selectedTimeframe, setSignals]);

  // Initial fetch on mount - use ref to track initialization
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    mountedRef.current = true;

    const init = async () => {
      await Promise.allSettled([
        fetch('/api/engine/market-data?symbol=' + selectedSymbol + '&timeframe=' + selectedTimeframe + '&count=200')
          .then(r => r.json()).then(data => {
            if (!mountedRef.current || !data) return;
            if (data.candles) setCandles(data.candles);
            if (data.currentPrice) setCurrentPrice(data.currentPrice);
            if (data.change24h !== undefined) setPriceChange24h(data.change24h);
            if (data.indicators) setIndicators(data.indicators);
            if (data.orderBook) setOrderBook(data.orderBook.bids, data.orderBook.asks);
            if (data.high24h !== undefined) setHigh24h(data.high24h);
            if (data.low24h !== undefined) setLow24h(data.low24h);
            if (data.volume24h !== undefined) setVolume24h(data.volume24h);
          }),
        fetch('/api/engine/risk').then(r => r.json()).then(data => {
          if (!mountedRef.current || !data) return;
          setRisk(data);
        }),
        fetch('/api/engine/performance').then(r => r.json()).then(data => {
          if (!mountedRef.current || !data) return;
          setPerformance(data);
        }),
        fetch('/api/engine/strategies?symbol=' + selectedSymbol + '&timeframe=' + selectedTimeframe)
          .then(r => r.json()).then(data => {
            if (!mountedRef.current || !data) return;
            if (data.signals) setSignals(data.signals);
          }),
      ]);
    };
    init();

    return () => { mountedRef.current = false; };
  }, []);

  // Set engine running
  useEffect(() => {
    setEngine({ status: 'RUNNING', connected: true, uptime: Date.now() });
  }, [setEngine]);

  // Real-time simulation: market data every 4s
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMarketData();
    }, 4000);
    return () => clearInterval(interval);
  }, [fetchMarketData]);

  // Strategies every 12s
  useEffect(() => {
    const interval = setInterval(() => {
      fetchStrategies();
    }, 12000);
    return () => clearInterval(interval);
  }, [fetchStrategies]);

  // Risk every 30s
  useEffect(() => {
    const interval = setInterval(() => {
      fetchRisk();
    }, 30000);
    return () => clearInterval(interval);
  }, [fetchRisk]);

  // Performance every 60s
  useEffect(() => {
    const interval = setInterval(() => {
      fetchPerformance();
    }, 60000);
    return () => clearInterval(interval);
  }, [fetchPerformance]);

  // Simulate trade generation occasionally
  useEffect(() => {
    const interval = setInterval(() => {
      if (candles.length === 0) return;
      const lastCandle = candles[candles.length - 1];
      if (!lastCandle) return;
      const symbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];
      const strategies: Array<'trend_following' | 'mean_reversion' | 'breakout' | 'smc'> = ['trend_following', 'mean_reversion', 'breakout', 'smc'];
      const qualities: Array<'A+' | 'A' | 'B' | 'C'> = ['A+', 'A', 'B', 'C'];
      const direction = Math.random() > 0.5 ? 'LONG' : 'SHORT';
      const isWin = Math.random() > 0.42;
      const pnlPct = isWin ? (0.3 + Math.random() * 2.5) : -(0.2 + Math.random() * 1.2);
      const basePrice = selectedSymbol === 'BTCUSDT' ? lastCandle.close : selectedSymbol === 'ETHUSDT' ? 3450 : 175;

      const trade: TradeData = {
        id: `sim_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        symbol: selectedSymbol,
        direction,
        strategy: strategies[Math.floor(Math.random() * strategies.length)],
        entryPrice: basePrice,
        exitPrice: direction === 'LONG' ? basePrice * (1 + pnlPct / 100) : basePrice * (1 - pnlPct / 100),
        stopLoss: direction === 'LONG' ? basePrice * 0.99 : basePrice * 1.01,
        takeProfit: direction === 'LONG' ? basePrice * 1.03 : basePrice * 0.97,
        positionSize: 0.01 + Math.random() * 0.5,
        leverage: 3,
        pnl: Math.round(pnlPct * basePrice * 0.1 * 100) / 100,
        pnlPercent: Math.round(pnlPct * 100) / 100,
        riskReward: isWin ? 2 + Math.random() * 2 : 0.5 + Math.random(),
        quality: qualities[Math.floor(Math.random() * qualities.length)],
        regime: Math.random() > 0.5 ? 'TRENDING' : 'RANGING',
        mae: Math.round((0.1 + Math.random() * 0.8) * 100) / 100,
        mfe: Math.round((0.5 + Math.random() * 3) * 100) / 100,
        holdTime: Math.round(15 + Math.random() * 1440),
        status: 'closed',
        enteredAt: new Date(Date.now() - 3600000).toISOString(),
        closedAt: new Date().toISOString(),
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      };
      useAppStore.getState().addTrade(trade);
      const eng = useAppStore.getState().engine;
      useAppStore.getState().setEngine({
        signalsGenerated: (eng.signalsGenerated || 0) + 1,
        signalsExecuted: (eng.signalsExecuted || 0) + 1,
        totalPnl: (eng.totalPnl || 0) + trade.pnl,
      });
    }, 15000);
    return () => clearInterval(interval);
  }, [candles, selectedSymbol, setEngine]);

  return (
    <div className="flex flex-col h-screen bg-background">
      <TerminalHeader />
      <TerminalTabBar />
      <div className="flex-1 overflow-hidden p-2 sm:p-3">
        {terminalTab === 'chart' && <ChartTab />}
        {terminalTab === 'signals' && <SignalsTab />}
        {terminalTab === 'risk' && <RiskTab />}
        {terminalTab === 'performance' && <PerformanceTab />}
        {terminalTab === 'journal' && <JournalTab />}
      </div>
      {/* Status bar */}
      <div className="flex items-center justify-between px-3 py-1 border-t border-border bg-surface text-[10px] text-muted-foreground shrink-0">
        <div className="flex items-center gap-3">
          <span>Symbol: <span className="text-foreground font-mono">{selectedSymbol}</span></span>
          <span>TF: <span className="text-foreground font-mono">{selectedTimeframe}</span></span>
          <span>Candles: <span className="text-foreground font-mono">{candles.length}</span></span>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden sm:inline">Last update: {lastFetch > 0 ? fmtTime(lastFetch) : '—'}</span>
          <span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-profit animate-pulse" /> LIVE</span>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// SETTINGS VIEW (simple)
// ──────────────────────────────────────────────────────────────
function SettingsView() {
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const setView = useAppStore((s) => s.setView);
  const [balance, setBalance] = useState(profile?.currentBalance || 1000);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="glass-card max-w-md w-full rounded-2xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold flex items-center gap-2"><Settings className="size-5" /> Settings</h2>
          <Button variant="ghost" size="sm" onClick={() => setView('terminal')}><ArrowLeft className="size-4 mr-1" /> Terminal</Button>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Current Balance</Label>
            <Input type="number" value={balance} onChange={(e) => setBalance(parseFloat(e.target.value) || 0)} className="bg-surface font-mono" />
          </div>
          <Button onClick={() => {
            if (profile) {
              setProfile({ ...profile, currentBalance: balance });
              toast.success('Balance updated');
            }
          }} className="w-full">Save Changes</Button>
          <Separator />
          <Button variant="outline" className="w-full text-loss border-loss/30 hover:bg-loss/10" onClick={() => {
            useAppStore.getState().setView('onboarding');
            useAppStore.getState().setOnboardingStep(0);
            toast.info('Redirecting to onboarding');
          }}>Reset Onboarding</Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// MAIN PAGE
// ──────────────────────────────────────────────────────────────
export default function HomePage() {
  const currentView = useAppStore((s) => s.currentView);

  return (
    <main className="h-screen overflow-hidden">
      <AnimatePresence mode="wait">
        {currentView === 'onboarding' && <OnboardingWizard key="onboarding" />}
        {currentView === 'terminal' && <TradingTerminal key="terminal" />}
        {currentView === 'settings' && <SettingsView key="settings" />}
      </AnimatePresence>
    </main>
  );
}
