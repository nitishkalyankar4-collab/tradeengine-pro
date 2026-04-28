'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  BarChart3, Bell, TrendingUp, TrendingDown, Target, Shield, Zap,
  Brain, Layers, ShieldCheck, Flame, Activity, LineChart, BookOpen,
  Settings, LayoutDashboard, ChevronRight, ChevronDown, ChevronUp,
  Plus, RefreshCw, Calendar, DollarSign, Percent, Clock, AlertTriangle,
  CheckCircle2, XCircle, MinusCircle, Info, ArrowLeft, ArrowRight,
  Timer, Star, CandlestickChart, Globe, Trophy, AlertOctagon,
  Eye, EyeOff, Edit3, Trash2, Download, CircleDot, Scale,
  TrendingUpIcon, Hash, ExternalLink, Copy, X, Menu,
  Briefcase, PieChart, FileText, Search, ArrowUpRight, ArrowDownRight,
} from 'lucide-react';
import { useAppStore, type AppView, type TradingProfileData, type TradeSetupData, type TradeData } from '@/lib/store';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Slider } from '@/components/ui/slider';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger,
} from '@/components/ui/dialog';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import { toast } from 'sonner';

// ──────────────────────────────────────────────
// Helper functions
// ──────────────────────────────────────────────
function formatCurrency(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

function formatPercent(n: number): string {
  return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;
}

function formatDate(d: string | undefined): string {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function getAssessment(returnPct: number, days: number): { label: string; color: string; emoji: string; suggestion: string } {
  const dailyReturn = Math.pow(1 + returnPct / 100, 1 / days) - 1;
  if (returnPct < 50) {
    return {
      label: 'Realistic & Safe',
      color: 'text-profit',
      emoji: '✅',
      suggestion: 'This is a reasonable target. Focus on consistency and risk management.',
    };
  } else if (returnPct <= 100) {
    return {
      label: 'Possible but Risky',
      color: 'text-warning',
      emoji: '⚠️',
      suggestion: 'Consider reducing your target or extending your timeline for better odds.',
    };
  } else if (returnPct <= 500) {
    return {
      label: 'High Risk',
      color: 'text-orange-400',
      emoji: '🔶',
      suggestion: `You'd need ${(dailyReturn * 100).toFixed(2)}% daily return. Consider a target of ${formatCurrency(days <= 30 ? 0 : 0)} or extending your timeline.`,
    };
  } else {
    return {
      label: 'Extremely Risky / Gambling',
      color: 'text-loss',
      emoji: '🚨',
      suggestion: `This is not realistic. ${(dailyReturn * 100).toFixed(2)}% daily is near-impossible. Reduce your target significantly.`,
    };
  }
}

const navItems: { view: AppView; label: string; icon: React.ReactNode }[] = [
  { view: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="size-5" /> },
  { view: 'analysis', label: 'Analysis', icon: <BarChart3 className="size-5" /> },
  { view: 'setups', label: 'Setups', icon: <Target className="size-5" /> },
  { view: 'journal', label: 'Journal', icon: <BookOpen className="size-5" /> },
  { view: 'plan', label: 'Plan', icon: <FileText className="size-5" /> },
  { view: 'performance', label: 'Performance', icon: <PieChart className="size-5" /> },
  { view: 'settings', label: 'Settings', icon: <Settings className="size-5" /> },
];

const bottomNavItems = navItems.slice(0, 4);

const personalityOptions = [
  { id: 'conservative', label: 'Conservative Trader', icon: Shield, desc: 'Low risk, slow growth, capital preservation' },
  { id: 'day_trader', label: 'Day Trader', icon: Zap, desc: 'Multiple daily trades, intraday analysis' },
  { id: 'scalper', label: 'Scalper', icon: Target, desc: 'Quick in-and-out, 1-5min charts' },
  { id: 'swing', label: 'Swing Trader', icon: TrendingUp, desc: 'Hold days, higher timeframe analysis' },
  { id: 'aggressive', label: 'Aggressive Trader', icon: Flame, desc: 'High risk, high reward, bold moves' },
  { id: 'ict', label: 'ICT Trader', icon: Brain, desc: 'Institutional order flow, killzone focused' },
  { id: 'smc', label: 'SMC Trader', icon: Layers, desc: 'Smart money concepts, structure analysis' },
  { id: 'risk_manager', label: 'Professional Risk Manager', icon: ShieldCheck, desc: 'Strict rules, mathematical approach' },
];

const fadeVariants = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

// ──────────────────────────────────────────────
// ONBOARDING: Step 0 – Welcome
// ──────────────────────────────────────────────
function OnboardingWelcome() {
  const setOnboardingStep = useAppStore((s) => s.setOnboardingStep);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="glass-card max-w-lg w-full rounded-2xl p-8 text-center space-y-6"
      >
        <div className="mx-auto flex size-20 items-center justify-center rounded-2xl bg-primary/10">
          <CandlestickChart className="size-10 text-profit" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight gradient-text">TradeMentor Pro</h1>
        <p className="text-muted-foreground text-lg leading-relaxed">
          Your professional crypto futures trading mentor. Get AI-powered analysis, risk-managed setups, and structured journaling — all in one terminal.
        </p>
        <div className="flex items-center justify-center gap-6 pt-2 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><ShieldCheck className="size-4 text-profit" /> Risk Managed</span>
          <span className="flex items-center gap-1.5"><Brain className="size-4 text-primary" /> AI Powered</span>
          <span className="flex items-center gap-1.5"><Target className="size-4 text-warning" /> Goal Focused</span>
        </div>
        <Button
          size="lg"
          className="mt-4 w-full text-base font-semibold animate-pulse"
          onClick={() => setOnboardingStep(1)}
        >
          Begin Setup <ArrowRight className="ml-2 size-5" />
        </Button>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────
// ONBOARDING: Step 1 – Goal Setup
// ──────────────────────────────────────────────
function OnboardingGoalSetup() {
  const { onboardingData, setOnboardingData, setOnboardingStep } = useAppStore();
  const [form, setForm] = useState({
    accountBalance: onboardingData.accountBalance || 1000,
    targetBalance: onboardingData.targetBalance || 5000,
    timelineDays: onboardingData.timelineDays || 90,
  });
  const update = (k: keyof typeof form, v: number) => setForm((p) => ({ ...p, [k]: v }));
  const canContinue = form.accountBalance > 0 && form.targetBalance > form.accountBalance && form.timelineDays > 0;

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div {...fadeVariants} animate="animate" className="glass-card max-w-md w-full rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Set Your Trading Goal</h2>
          <p className="text-muted-foreground mt-1">Define your starting point and what you want to achieve.</p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><DollarSign className="size-4 text-profit" /> Account Balance (USDT)</Label>
            <Input
              type="number"
              value={form.accountBalance}
              onChange={(e) => update('accountBalance', parseFloat(e.target.value) || 0)}
              min={1}
              className="bg-surface"
            />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><Target className="size-4 text-warning" /> Target Balance (USDT)</Label>
            <Input
              type="number"
              value={form.targetBalance}
              onChange={(e) => update('targetBalance', parseFloat(e.target.value) || 0)}
              min={1}
              className="bg-surface"
            />
          </div>
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><Clock className="size-4 text-primary" /> Timeline (Days)</Label>
            <Input
              type="number"
              value={form.timelineDays}
              onChange={(e) => update('timelineDays', parseInt(e.target.value) || 0)}
              min={1}
              className="bg-surface"
            />
          </div>
        </div>
        <Button className="w-full" disabled={!canContinue} onClick={() => {
          setOnboardingData(form);
          setOnboardingStep(2);
        }}>
          Continue <ArrowRight className="ml-2 size-4" />
        </Button>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────
// ONBOARDING: Step 2 – Reality Check
// ──────────────────────────────────────────────
function OnboardingRealityCheck() {
  const { onboardingData, setOnboardingStep } = useAppStore();
  const balance = onboardingData.accountBalance || 1000;
  const target = onboardingData.targetBalance || 5000;
  const days = onboardingData.timelineDays || 90;
  const returnPct = ((target - balance) / balance) * 100;
  const dailyReturn = (Math.pow(1 + returnPct / 100, 1 / days) - 1) * 100;
  const assessment = getAssessment(returnPct, days);
  const suggestedTarget = balance * 1.3;

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div {...fadeVariants} animate="animate" className="glass-card max-w-md w-full rounded-2xl p-6 space-y-6">
        <div>
          <h2 className="text-2xl font-bold">Reality Check</h2>
          <p className="text-muted-foreground mt-1">Let&apos;s see how realistic your goal is.</p>
        </div>
        <Card className="bg-surface border-border">
          <CardContent className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Required Return</span>
              <span className={`text-xl font-bold ${assessment.color}`}>{returnPct.toFixed(1)}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Required Daily Return</span>
              <span className="font-semibold">{dailyReturn.toFixed(3)}%</span>
            </div>
            <Progress value={Math.min(returnPct, 100)} className="h-3" />
            <div className={`text-center text-lg font-bold ${assessment.color}`}>
              {assessment.emoji} {assessment.label}
            </div>
            <p className="text-sm text-muted-foreground">{assessment.suggestion}</p>
            {returnPct > 100 && (
              <div className="rounded-lg bg-warning/10 border border-warning/20 p-3 text-sm">
                <span className="text-warning font-medium">Suggested target:</span>{' '}
                {formatCurrency(suggestedTarget)} ({formatPercent(30)}) in {days} days
              </div>
            )}
          </CardContent>
        </Card>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setOnboardingStep(1)}>
            <ArrowLeft className="mr-2 size-4" /> Adjust Goal
          </Button>
          <Button className="flex-1" onClick={() => setOnboardingStep(3)}>
            Accept & Continue <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────
// ONBOARDING: Step 3 – Risk Questionnaire
// ──────────────────────────────────────────────
function OnboardingRiskQuestionnaire() {
  const { onboardingData, setOnboardingData, setOnboardingStep } = useAppStore();
  const [form, setForm] = useState({
    riskPerTrade: onboardingData.riskPerTrade || 2,
    maxTotalLoss: onboardingData.maxTotalLoss || 20,
    tradesPerDay: onboardingData.tradesPerDay || '3-5',
    tradingStyle: onboardingData.tradingStyle || 'day_trading',
    experienceLevel: onboardingData.experienceLevel || 'beginner',
    exchange: onboardingData.exchange || 'binance',
    leverage: onboardingData.leverage || 5,
    emotionalTolerance: onboardingData.emotionalTolerance || 'moderate',
  });

  const update = (k: string, v: string | number) => setForm((p) => ({ ...p, [k]: v }));

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div {...fadeVariants} animate="animate" className="glass-card max-w-md w-full rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-2xl font-bold">Risk Profile</h2>
          <p className="text-muted-foreground mt-1">Help us understand your trading style and risk tolerance.</p>
        </div>
        <ScrollArea className="max-h-[65vh] pr-2 space-y-5">
          {/* Risk Per Trade */}
          <div className="space-y-2">
            <Label className="flex justify-between"><span>Risk Per Trade</span><span className="text-profit font-bold">{form.riskPerTrade}%</span></Label>
            <Slider value={[form.riskPerTrade]} min={1} max={5} step={0.5}
              onValueChange={([v]) => update('riskPerTrade', v)} />
          </div>
          {/* Max Total Loss */}
          <div className="space-y-2">
            <Label className="flex justify-between"><span>Max Total Loss Tolerance</span><span className="text-loss font-bold">{form.maxTotalLoss}%</span></Label>
            <Slider value={[form.maxTotalLoss]} min={10} max={50} step={5}
              onValueChange={([v]) => update('maxTotalLoss', v)} />
          </div>
          {/* Trades Per Day */}
          <div className="space-y-2">
            <Label>Trades Per Day</Label>
            <Select value={form.tradesPerDay} onValueChange={(v) => update('tradesPerDay', v)}>
              <SelectTrigger className="bg-surface"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="1-2">1–2</SelectItem>
                <SelectItem value="3-5">3–5</SelectItem>
                <SelectItem value="5-10">5–10</SelectItem>
                <SelectItem value="10+">10+</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {/* Trading Style */}
          <div className="space-y-2">
            <Label>Trading Style</Label>
            <RadioGroup value={form.tradingStyle} onValueChange={(v) => update('tradingStyle', v)} className="grid grid-cols-2 gap-2">
              <Label htmlFor="scalping" className="flex items-center gap-2 rounded-lg bg-surface p-3 cursor-pointer border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="scalping" id="scalping" /> Scalping
              </Label>
              <Label htmlFor="day_trading" className="flex items-center gap-2 rounded-lg bg-surface p-3 cursor-pointer border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="day_trading" id="day_trading" /> Day Trading
              </Label>
              <Label htmlFor="swing_trading" className="flex items-center gap-2 rounded-lg bg-surface p-3 cursor-pointer border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="swing_trading" id="swing_trading" /> Swing Trading
              </Label>
            </RadioGroup>
          </div>
          {/* Experience Level */}
          <div className="space-y-2">
            <Label>Experience Level</Label>
            <RadioGroup value={form.experienceLevel} onValueChange={(v) => update('experienceLevel', v)} className="grid grid-cols-3 gap-2">
              <Label htmlFor="beginner" className="flex items-center gap-1.5 rounded-lg bg-surface p-3 cursor-pointer text-center justify-center border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="beginner" id="beginner" className="sr-only" /> Beginner
              </Label>
              <Label htmlFor="intermediate" className="flex items-center gap-1.5 rounded-lg bg-surface p-3 cursor-pointer text-center justify-center border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="intermediate" id="intermediate" className="sr-only" /> Intermediate
              </Label>
              <Label htmlFor="advanced" className="flex items-center gap-1.5 rounded-lg bg-surface p-3 cursor-pointer text-center justify-center border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="advanced" id="advanced" className="sr-only" /> Advanced
              </Label>
            </RadioGroup>
          </div>
          {/* Exchange */}
          <div className="space-y-2">
            <Label>Preferred Exchange</Label>
            <Select value={form.exchange} onValueChange={(v) => update('exchange', v)}>
              <SelectTrigger className="bg-surface"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="binance">Binance</SelectItem>
                <SelectItem value="bybit">Bybit</SelectItem>
                <SelectItem value="okx">OKX</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {/* Leverage */}
          <div className="space-y-2">
            <Label className="flex justify-between"><span>Leverage Comfort</span><span className="text-warning font-bold">{form.leverage}x</span></Label>
            <Slider value={[form.leverage]} min={1} max={50} step={1}
              onValueChange={([v]) => update('leverage', v)} />
          </div>
          {/* Emotional Tolerance */}
          <div className="space-y-2">
            <Label>Emotional Tolerance</Label>
            <RadioGroup value={form.emotionalTolerance} onValueChange={(v) => update('emotionalTolerance', v)} className="grid grid-cols-3 gap-2">
              <Label htmlFor="calm" className="flex items-center gap-1.5 rounded-lg bg-surface p-3 cursor-pointer text-center justify-center border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="calm" id="calm" className="sr-only" /> Calm
              </Label>
              <Label htmlFor="moderate" className="flex items-center gap-1.5 rounded-lg bg-surface p-3 cursor-pointer text-center justify-center border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="moderate" id="moderate" className="sr-only" /> Moderate
              </Label>
              <Label htmlFor="anxious" className="flex items-center gap-1.5 rounded-lg bg-surface p-3 cursor-pointer text-center justify-center border border-transparent has-[:checked]:border-primary has-[:checked]:bg-primary/10">
                <RadioGroupItem value="anxious" id="anxious" className="sr-only" /> Anxious
              </Label>
            </RadioGroup>
          </div>
        </ScrollArea>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setOnboardingStep(2)}>
            <ArrowLeft className="mr-2 size-4" /> Back
          </Button>
          <Button className="flex-1" onClick={() => {
            setOnboardingData({ ...form, tradesPerDay: Number(form.tradesPerDay.split('-')[0]) || 3 });
            setOnboardingStep(4);
          }}>
            Continue <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────
// ONBOARDING: Step 4 – Trader Personality
// ──────────────────────────────────────────────
function OnboardingPersonality() {
  const { onboardingData, setOnboardingData, setOnboardingStep } = useAppStore();
  const [selected, setSelected] = useState(onboardingData.traderPersonality || '');

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div {...fadeVariants} animate="animate" className="glass-card max-w-lg w-full rounded-2xl p-6 space-y-5">
        <div>
          <h2 className="text-2xl font-bold">Choose Your Mentor Type</h2>
          <p className="text-muted-foreground mt-1">Select the trading personality that resonates with you.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[55vh] overflow-y-auto pr-1">
          {personalityOptions.map((opt) => {
            const Icon = opt.icon;
            const isActive = selected === opt.id;
            return (
              <motion.button
                key={opt.id}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelected(opt.id)}
                className={`flex items-start gap-3 rounded-xl p-4 text-left border-2 transition-all duration-200 ${
                  isActive
                    ? 'border-profit bg-profit/10 shadow-[0_0_15px_oklch(0.72_0.19_165/20%)]'
                    : 'border-transparent bg-surface hover:bg-surface-hover'
                }`}
              >
                <Icon className={`size-6 shrink-0 mt-0.5 ${isActive ? 'text-profit' : 'text-muted-foreground'}`} />
                <div>
                  <div className={`font-semibold text-sm ${isActive ? 'text-profit' : ''}`}>{opt.label}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">{opt.desc}</div>
                </div>
              </motion.button>
            );
          })}
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setOnboardingStep(3)}>
            <ArrowLeft className="mr-2 size-4" /> Back
          </Button>
          <Button className="flex-1" disabled={!selected} onClick={() => {
            setOnboardingData({ traderPersonality: selected });
            setOnboardingStep(5);
          }}>
            Continue <ArrowRight className="ml-2 size-4" />
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────
// ONBOARDING: Step 5 – Complete & Launch
// ──────────────────────────────────────────────
function OnboardingComplete() {
  const { onboardingData, setProfile, setOnboardingStep } = useAppStore();
  const [loading, setLoading] = useState(false);

  const personality = personalityOptions.find((p) => p.id === onboardingData.traderPersonality);
  const returnPct = onboardingData.accountBalance && onboardingData.targetBalance
    ? ((onboardingData.targetBalance - onboardingData.accountBalance) / onboardingData.accountBalance) * 100
    : 0;

  const handleLaunch = async () => {
    setLoading(true);
    try {
      const profilePayload: TradingProfileData = {
        accountBalance: onboardingData.accountBalance || 1000,
        targetBalance: onboardingData.targetBalance || 5000,
        timelineDays: onboardingData.timelineDays || 90,
        riskPerTrade: onboardingData.riskPerTrade || 2,
        maxTotalLoss: onboardingData.maxTotalLoss || 20,
        tradesPerDay: onboardingData.tradesPerDay as unknown as number || 3,
        tradingStyle: onboardingData.tradingStyle || 'day_trading',
        experienceLevel: onboardingData.experienceLevel || 'beginner',
        exchange: onboardingData.exchange || 'binance',
        leverage: onboardingData.leverage || 5,
        emotionalTolerance: onboardingData.emotionalTolerance || 'moderate',
        tradingHours: '{}',
        traderPersonality: onboardingData.traderPersonality || 'day_trader',
        preferredCoins: '["BTC","ETH","SOL"]',
        onboardingComplete: true,
        currentBalance: onboardingData.accountBalance || 1000,
      };
      // Save profile to API
      await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(profilePayload) });
      setProfile(profilePayload);
      toast.success('Trading dashboard ready!');
    } catch {
      // Even if API fails, allow local usage
      const profilePayload: TradingProfileData = {
        accountBalance: onboardingData.accountBalance || 1000,
        targetBalance: onboardingData.targetBalance || 5000,
        timelineDays: onboardingData.timelineDays || 90,
        riskPerTrade: onboardingData.riskPerTrade || 2,
        maxTotalLoss: onboardingData.maxTotalLoss || 20,
        tradesPerDay: onboardingData.tradesPerDay as unknown as number || 3,
        tradingStyle: onboardingData.tradingStyle || 'day_trading',
        experienceLevel: onboardingData.experienceLevel || 'beginner',
        exchange: onboardingData.exchange || 'binance',
        leverage: onboardingData.leverage || 5,
        emotionalTolerance: onboardingData.emotionalTolerance || 'moderate',
        tradingHours: '{}',
        traderPersonality: onboardingData.traderPersonality || 'day_trader',
        preferredCoins: '["BTC","ETH","SOL"]',
        onboardingComplete: true,
        currentBalance: onboardingData.accountBalance || 1000,
      };
      setProfile(profilePayload);
      toast.success('Trading dashboard ready!');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div {...fadeVariants} animate="animate" className="glass-card max-w-md w-full rounded-2xl p-6 space-y-5">
        <div className="text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-profit/10 mb-3">
            <CheckCircle2 className="size-8 text-profit" />
          </div>
          <h2 className="text-2xl font-bold">Setup Complete!</h2>
          <p className="text-muted-foreground mt-1">Here&apos;s a summary of your trading profile.</p>
        </div>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between bg-surface rounded-lg p-3"><span className="text-muted-foreground">Starting Balance</span><span className="font-semibold">{formatCurrency(onboardingData.accountBalance || 0)}</span></div>
          <div className="flex justify-between bg-surface rounded-lg p-3"><span className="text-muted-foreground">Target</span><span className="font-semibold">{formatCurrency(onboardingData.targetBalance || 0)}</span></div>
          <div className="flex justify-between bg-surface rounded-lg p-3"><span className="text-muted-foreground">Return Needed</span><span className="font-semibold text-warning">{returnPct.toFixed(1)}%</span></div>
          <div className="flex justify-between bg-surface rounded-lg p-3"><span className="text-muted-foreground">Timeline</span><span className="font-semibold">{onboardingData.timelineDays || 90} days</span></div>
          <div className="flex justify-between bg-surface rounded-lg p-3"><span className="text-muted-foreground">Risk / Trade</span><span className="font-semibold">{onboardingData.riskPerTrade || 2}%</span></div>
          <div className="flex justify-between bg-surface rounded-lg p-3"><span className="text-muted-foreground">Leverage</span><span className="font-semibold">{onboardingData.leverage || 5}x</span></div>
          <div className="flex justify-between bg-surface rounded-lg p-3"><span className="text-muted-foreground">Mentor Type</span><span className="font-semibold text-profit">{personality?.label}</span></div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={() => setOnboardingStep(4)}>
            <ArrowLeft className="mr-2 size-4" /> Edit
          </Button>
          <Button className="flex-1" disabled={loading} onClick={handleLaunch}>
            {loading ? <RefreshCw className="mr-2 size-4 animate-spin" /> : <CandlestickChart className="mr-2 size-4" />}
            Launch Dashboard
          </Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────
// ONBOARDING WRAPPER
// ──────────────────────────────────────────────
function OnboardingWizard() {
  const step = useAppStore((s) => s.onboardingStep);
  return (
    <AnimatePresence mode="wait">
      {step === 0 && <OnboardingWelcome key="s0" />}
      {step === 1 && <OnboardingGoalSetup key="s1" />}
      {step === 2 && <OnboardingRealityCheck key="s2" />}
      {step === 3 && <OnboardingRiskQuestionnaire key="s3" />}
      {step === 4 && <OnboardingPersonality key="s4" />}
      {step === 5 && <OnboardingComplete key="s5" />}
    </AnimatePresence>
  );
}

// ──────────────────────────────────────────────
// SIDEBAR (Desktop)
// ──────────────────────────────────────────────
function Sidebar() {
  const currentView = useAppStore((s) => s.currentView);
  const setView = useAppStore((s) => s.setView);
  const sidebarOpen = useAppStore((s) => s.sidebarOpen);
  const setSidebarOpen = useAppStore((s) => s.setSidebarOpen);

  return (
    <>
      {/* Mobile overlay */}
      {sidebarOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside className={`fixed top-0 left-0 z-50 h-full w-64 bg-surface border-r border-border flex flex-col transition-transform duration-300 md:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center gap-2 px-4 py-5 border-b border-border">
          <CandlestickChart className="size-7 text-profit" />
          <span className="text-lg font-bold gradient-text">TradeMentor</span>
          <Button variant="ghost" size="icon" className="ml-auto md:hidden" onClick={() => setSidebarOpen(false)}>
            <X className="size-5" />
          </Button>
        </div>
        <nav className="flex-1 px-2 py-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.view}
              onClick={() => { setView(item.view); setSidebarOpen(false); }}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                currentView === item.view
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-surface-hover hover:text-foreground'
              }`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <p className="text-xs text-muted-foreground text-center">Crypto Futures Mentor</p>
        </div>
      </aside>
    </>
  );
}

// ──────────────────────────────────────────────
// BOTTOM BAR (Mobile)
// ──────────────────────────────────────────────
function BottomBar() {
  const currentView = useAppStore((s) => s.currentView);
  const setView = useAppStore((s) => s.setView);

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-border bg-surface py-2 md:hidden">
      {bottomNavItems.map((item) => {
        const isActive = currentView === item.view;
        return (
          <button
            key={item.view}
            onClick={() => setView(item.view)}
            className={`flex flex-col items-center gap-0.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              isActive ? 'text-primary' : 'text-muted-foreground'
            }`}
          >
            {item.icon}
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

// ──────────────────────────────────────────────
// DASHBOARD VIEW
// ──────────────────────────────────────────────
function DashboardView() {
  const { profile, marketData, trades, setView, setSidebarOpen, setMarketData, dailyAnalysis, setDailyAnalysis, calculatePerformance } = useAppStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/market');
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data)) setMarketData(data);
          else if (data?.coins) setMarketData(data.coins);
        }
      } catch {}
      setLoading(false);
    };
    load();
    calculatePerformance();
  }, [setMarketData, calculatePerformance]);

  useEffect(() => {
    if (!dailyAnalysis) {
      // Fetch analysis on first load
      fetch('/api/analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
        .then(r => r.json())
        .then(d => { if (d) setDailyAnalysis(d); })
        .catch(() => {});
    }
  }, [dailyAnalysis, setDailyAnalysis]);

  if (!profile) return null;

  const balanceChange = profile.currentBalance && profile.accountBalance
    ? ((profile.currentBalance - profile.accountBalance) / profile.accountBalance) * 100
    : 0;
  const closedTrades = trades.filter((t) => t.status !== 'open');
  const wins = closedTrades.filter((t) => t.pnl > 0).length;
  const winRate = closedTrades.length > 0 ? (wins / closedTrades.length) * 100 : 0;
  const openTrades = trades.filter((t) => t.status === 'open');
  const todayPnl = closedTrades
    .filter((t) => t.closedAt && new Date(t.closedAt).toDateString() === new Date().toDateString())
    .reduce((s, t) => s + t.pnl, 0);
  const progressPct = profile.targetBalance > profile.accountBalance
    ? Math.min(((profile.currentBalance - profile.accountBalance) / (profile.targetBalance - profile.accountBalance)) * 100, 100)
    : 0;
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - profile.timelineDays);
  const daysRemaining = Math.max(0, profile.timelineDays - Math.floor((Date.now() - startDate.getTime()) / 86400000));
  const rawSentiment = dailyAnalysis?.marketTrend || 'neutral';
  const marketSentiment = rawSentiment.charAt(0).toUpperCase() + rawSentiment.slice(1);

  const stats = [
    { label: 'Current Balance', value: formatCurrency(profile.currentBalance), sub: formatPercent(balanceChange), color: balanceChange >= 0 ? 'text-profit' : 'text-loss', icon: DollarSign },
    { label: 'Target Balance', value: formatCurrency(profile.targetBalance), sub: formatPercent(((profile.targetBalance - profile.accountBalance) / profile.accountBalance) * 100), color: 'text-warning', icon: Target },
    { label: "Today's P&L", value: formatCurrency(todayPnl), sub: todayPnl >= 0 ? 'Profit' : 'Loss', color: todayPnl >= 0 ? 'text-profit' : 'text-loss', icon: todayPnl >= 0 ? TrendingUp : TrendingDown },
    { label: 'Win Rate', value: `${winRate.toFixed(1)}%`, sub: `${wins}W / ${closedTrades.length - wins}L`, color: winRate >= 50 ? 'text-profit' : 'text-loss', icon: Percent },
    { label: 'Active Trades', value: openTrades.length.toString(), sub: 'Open positions', color: 'text-primary', icon: Activity },
    { label: 'Days Remaining', value: daysRemaining.toString(), sub: `of ${profile.timelineDays}`, color: 'text-foreground', icon: Timer },
  ];

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSidebarOpen(true)}>
            <Menu className="size-5" />
          </Button>
          <h1 className="text-xl font-bold">Dashboard</h1>
          <Badge variant={marketSentiment === 'Bullish' ? 'default' : marketSentiment === 'Bearish' ? 'destructive' : 'secondary'}>
            {marketSentiment === 'Bullish' ? <TrendingUp className="size-3 mr-1" /> : marketSentiment === 'Bearish' ? <TrendingDown className="size-3 mr-1" /> : <MinusCircle className="size-3 mr-1" />}
            {marketSentiment}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground hidden sm:block">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</span>
          <Button variant="ghost" size="icon"><Bell className="size-5" /></Button>
        </div>
      </div>

      {/* Progress toward goal */}
      <Card className="bg-surface border-border">
        <CardContent className="p-4">
          <div className="flex justify-between text-sm mb-2">
            <span className="text-muted-foreground">Progress to Goal</span>
            <span className="font-semibold text-profit">{progressPct.toFixed(1)}%</span>
          </div>
          <Progress value={progressPct} className="h-3" />
          <div className="flex justify-between text-xs text-muted-foreground mt-1.5">
            <span>{formatCurrency(profile.accountBalance)}</span>
            <span>{formatCurrency(profile.targetBalance)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {stats.map((s, i) => (
          <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
            <Card className="bg-surface border-border">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-2">
                  <s.icon className="size-4 text-muted-foreground" />
                  <span className="text-xs text-muted-foreground">{s.label}</span>
                </div>
                <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{s.sub}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Active Trade */}
      {openTrades.length > 0 && (
        <Card className="bg-surface border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Activity className="size-4 text-profit animate-pulse" /> Active Position
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 pt-0">
            {openTrades.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-lg bg-background/50 p-3">
                <div>
                  <div className="font-semibold">{t.asset} <Badge className="ml-1" variant={t.direction === 'LONG' ? 'default' : 'destructive'}>{t.direction}</Badge></div>
                  <div className="text-xs text-muted-foreground mt-0.5">Entry: ${t.actualEntry.toFixed(2)} | Leverage: {t.leverage}x</div>
                </div>
                <div className="text-right">
                  <div className={`font-bold ${t.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>
                    {t.pnl >= 0 ? '+' : ''}{formatCurrency(t.pnl)}
                  </div>
                  <div className="text-xs text-muted-foreground">{formatPercent(t.pnlPercent)}</div>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Market Overview */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Globe className="size-4" /> Market Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          {loading ? (
            <div className="space-y-2"><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /><Skeleton className="h-10 w-full" /></div>
          ) : marketData.length === 0 ? (
            <p className="text-muted-foreground text-sm">No market data available.</p>
          ) : (
            <div className="space-y-2">
              {marketData.slice(0, 5).map((m) => (
                <div key={m.symbol} className="flex items-center justify-between rounded-lg bg-background/50 p-3">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold text-sm">{m.symbol}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-sm">${m.price >= 1 ? m.price.toLocaleString(undefined, { maximumFractionDigits: 2 }) : m.price.toPrecision(4)}</div>
                    <div className={`text-xs ${m.change24h >= 0 ? 'text-profit' : 'text-loss'}`}>
                      {formatPercent(m.change24h)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Button variant="outline" className="h-auto py-4 flex-col gap-2 bg-surface border-border" onClick={() => setView('setups')}>
          <Target className="size-5 text-profit" /> Request Setup
        </Button>
        <Button variant="outline" className="h-auto py-4 flex-col gap-2 bg-surface border-border" onClick={() => setView('analysis')}>
          <BarChart3 className="size-5 text-primary" /> View Analysis
        </Button>
        <Button variant="outline" className="h-auto py-4 flex-col gap-2 bg-surface border-border" onClick={() => setView('journal')}>
          <BookOpen className="size-5 text-warning" /> Journal Entry
        </Button>
      </div>

      {/* Risk Disclaimer */}
      <p className="text-xs text-muted-foreground text-center pb-4">
        Trading crypto futures involves substantial risk of loss. This app provides educational guidance, not financial advice. Past performance does not guarantee future results.
      </p>
    </div>
  );
}

// ──────────────────────────────────────────────
// ANALYSIS VIEW
// ──────────────────────────────────────────────
function AnalysisView() {
  const { dailyAnalysis, setDailyAnalysis } = useAppStore();
  const [loading, setLoading] = useState(!dailyAnalysis);

  useEffect(() => {
    if (!dailyAnalysis) {
      fetch('/api/analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) })
        .then(r => r.json())
        .then(d => { setDailyAnalysis(d); setLoading(false); })
        .catch(() => setLoading(false));
    }
  }, [dailyAnalysis, setDailyAnalysis]);

  const generateNew = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ refresh: true }) });
      if (res.ok) {
        const data = await res.json();
        setDailyAnalysis(data);
        toast.success('New analysis generated!');
      }
    } catch {
      toast.error('Failed to generate analysis');
    }
    setLoading(false);
  };

  const analysis = dailyAnalysis;

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Daily Analysis</h2>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const sentimentScore = analysis?.sentimentScore || 50;
  const sentimentColor = sentimentScore >= 70 ? 'text-profit' : sentimentScore >= 40 ? 'text-warning' : 'text-loss';
  const sentimentEmoji = sentimentScore >= 70 ? '🟢' : sentimentScore >= 40 ? '🟡' : '🔴';
  const riskLevel = analysis?.riskLevel || 'Medium';
  const riskColor = riskLevel === 'Low' ? 'text-profit' : riskLevel === 'Medium' ? 'text-warning' : riskLevel === 'High' ? 'text-orange-400' : 'text-loss';

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Daily Analysis</h2>
        <Button variant="outline" size="sm" onClick={generateNew} disabled={loading}>
          <RefreshCw className={`mr-2 size-4 ${loading ? 'animate-spin' : ''}`} /> Generate New
        </Button>
      </div>

      {/* Daily Briefing */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <BarChart3 className="size-4" /> Daily Briefing
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {analysis?.briefing || 'Market shows moderate volatility with mixed signals across major pairs. BTC is consolidating above key support. Monitor volume for breakout confirmation.'}
          </p>
        </CardContent>
      </Card>

      {/* Sentiment + Risk */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card className="bg-surface border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-2">Market Sentiment</p>
            <div className={`text-4xl font-bold ${sentimentColor}`}>{sentimentEmoji} {sentimentScore}/100</div>
            <Badge variant="secondary" className="mt-2">{analysis?.sentiment || 'Neutral'}</Badge>
          </CardContent>
        </Card>
        <Card className="bg-surface border-border">
          <CardContent className="p-4 text-center">
            <p className="text-xs text-muted-foreground mb-2">Risk Level Today</p>
            <div className={`text-4xl font-bold ${riskColor}`}>
              <AlertTriangle className="inline size-10 mb-1" />
            </div>
            <Badge variant={riskLevel === 'Low' ? 'default' : riskLevel === 'Extreme' ? 'destructive' : 'secondary'} className="mt-2">{riskLevel}</Badge>
          </CardContent>
        </Card>
      </div>

      {/* Key Levels */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Target className="size-4" /> Key Levels
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="space-y-2">
            {(analysis?.keyLevels || [
              { type: 'Resistance', price: 72500, note: 'Strong weekly resistance' },
              { type: 'Support', price: 65200, note: 'Daily demand zone' },
              { type: 'Resistance', price: 68800, note: 'Intraday level' },
            ]).map((level: any, i: number) => (
              <div key={i} className="flex items-center justify-between rounded-lg bg-background/50 p-2.5">
                <div className="flex items-center gap-2">
                  <Badge variant={level.type === 'Support' ? 'default' : 'destructive'} className="text-xs">{level.type}</Badge>
                  <span className="text-sm text-muted-foreground">{level.note || ''}</span>
                </div>
                <span className="font-semibold text-sm">${typeof level.price === 'number' ? level.price.toLocaleString() : level.price}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Market Structure */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Layers className="size-4" /> Market Structure
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {analysis?.marketStructure || 'BTC is forming higher highs and higher lows on the daily timeframe, indicating bullish structure. Watch for a break below the last higher low at $65,200 which would invalidate the bullish bias and signal a potential trend change.'}
          </p>
        </CardContent>
      </Card>

      {/* Major News */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Info className="size-4" /> Major News
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-2">
          {(analysis?.news || [
            { title: 'Fed holds rates steady, signals cautious outlook', impact: 'Medium' },
            { title: 'BTC ETF sees $200M inflows yesterday', impact: 'High' },
            { title: 'Crypto regulations proposed in EU parliament', impact: 'Low' },
          ]).map((item: any, i: number) => (
            <div key={i} className="flex items-start justify-between rounded-lg bg-background/50 p-3">
              <div className="flex-1">
                <p className="text-sm font-medium">{item.title}</p>
              </div>
              <Badge variant={item.impact === 'High' ? 'destructive' : item.impact === 'Medium' ? 'secondary' : 'outline'} className="ml-2 shrink-0">{item.impact}</Badge>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Trading Approach */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <LightbulbIcon className="size-4" /> Recommended Approach
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {analysis?.recommendation || 'Focus on long setups near support with tight stop losses. Avoid shorting in an overall bullish market unless clear bearish divergence forms on the 4H chart. Risk no more than 2% per trade given current volatility.'}
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

function LightbulbIcon({ className }: { className?: string }) {
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/></svg>;
}

// ──────────────────────────────────────────────
// TRADE SETUPS VIEW
// ──────────────────────────────────────────────
function SetupsView() {
  const { setups, addSetup, profile } = useAppStore();
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const requestSetup = async () => {
    if (!profile) return;
    setLoading(true);
    try {
      const res = await fetch('/api/setups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, coins: profile.preferredCoins }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.setup) {
          addSetup(data.setup);
          toast.success('New setup generated!');
        } else if (data?.id) {
          addSetup(data);
          toast.success('New setup generated!');
        }
      } else {
        toast.error('Failed to generate setup');
      }
    } catch {
      toast.error('Failed to generate setup');
    }
    setLoading(false);
  };

  const enterTrade = async (setup: TradeSetupData) => {
    if (!profile) return;
    try {
      const trade: TradeData = {
        id: setup.id,
        setupId: setup.id,
        asset: setup.asset,
        direction: setup.direction,
        plannedEntry: setup.entryPrice,
        actualEntry: setup.entryPrice,
        exitPrice: 0,
        stopLoss: setup.stopLoss,
        takeProfit: setup.takeProfit,
        positionSizeUSD: setup.positionSizeUSD,
        leverage: setup.leverageRecommended,
        pnl: 0,
        pnlPercent: 0,
        reason: setup.reason,
        whatHappened: '',
        mistakes: '',
        emotion: '',
        strategyUsed: '',
        lessonsLearned: '',
        status: 'open',
        createdAt: new Date().toISOString(),
        enteredAt: new Date().toISOString(),
      };
      await fetch('/api/trades', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(trade),
      });
      const { addTrade } = useAppStore.getState();
      addTrade(trade);
      toast.success(`Entered ${setup.direction} ${setup.asset}!`);
    } catch {
      toast.error('Failed to enter trade');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Trade Setups</h2>
        <Button size="sm" onClick={requestSetup} disabled={loading}>
          {loading ? <RefreshCw className="mr-2 size-4 animate-spin" /> : <Plus className="mr-2 size-4" />}
          Request New Setup
        </Button>
      </div>

      {setups.length === 0 ? (
        <motion.div {...fadeVariants} animate="animate">
          <Card className="bg-surface border-border">
            <CardContent className="py-16 text-center">
              <Target className="mx-auto size-12 text-muted-foreground/40 mb-4" />
              <p className="text-muted-foreground">No active setups.</p>
              <p className="text-sm text-muted-foreground mt-1">Request a new setup to get started.</p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {setups.map((setup, i) => {
            const isExpanded = expandedId === setup.id;
            const isLong = setup.direction === 'LONG';
            return (
              <motion.div key={setup.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
                <Card className="bg-surface border-border overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-lg">{setup.asset}</span>
                        <Badge variant={isLong ? 'default' : 'destructive'}>
                          {isLong ? <ArrowUpRight className="size-3 mr-0.5" /> : <ArrowDownRight className="size-3 mr-0.5" />}
                          {setup.direction}
                        </Badge>
                      </div>
                      <Badge variant="outline" className="text-xs">RR {setup.riskRewardRatio}</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-2 mb-3 text-sm">
                      <div className="bg-background/50 rounded-lg p-2 text-center">
                        <div className="text-xs text-muted-foreground">Entry</div>
                        <div className="font-semibold">${setup.entryPrice.toLocaleString()}</div>
                      </div>
                      <div className="bg-background/50 rounded-lg p-2 text-center">
                        <div className="text-xs text-muted-foreground">SL</div>
                        <div className="font-semibold text-loss">${setup.stopLoss.toLocaleString()}</div>
                      </div>
                      <div className="bg-background/50 rounded-lg p-2 text-center">
                        <div className="text-xs text-muted-foreground">TP</div>
                        <div className="font-semibold text-profit">${setup.takeProfit.toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="mb-3">
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-muted-foreground">Confidence</span>
                        <span className="font-medium">{setup.confidence}%</span>
                      </div>
                      <Progress value={setup.confidence} className="h-2" />
                    </div>
                    <div className="flex items-center gap-2">
                      <Button size="sm" className="flex-1" onClick={() => enterTrade(setup)} disabled={setup.status === 'entered'}>
                        <CheckCircle2 className="mr-1.5 size-4" /> {setup.status === 'entered' ? 'Entered' : "I've Entered This Trade"}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setExpandedId(isExpanded ? null : setup.id)}>
                        {isExpanded ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
                      </Button>
                    </div>
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <Separator className="my-3" />
                          <div className="space-y-2 text-sm">
                            <div><span className="text-muted-foreground">Reason:</span><p className="mt-0.5">{setup.reason}</p></div>
                            <div><span className="text-muted-foreground">Plan B:</span><p className="mt-0.5">{setup.planB}</p></div>
                            <div><span className="text-muted-foreground">Market Context:</span><p className="mt-0.5">{setup.marketContext}</p></div>
                            <div className="flex gap-4 text-xs text-muted-foreground">
                              <span>Timeframe: {setup.primaryTimeframe}</span>
                              <span>Duration: {setup.expectedDuration}</span>
                              <span>Leverage: {setup.leverageRecommended}x</span>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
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

// ──────────────────────────────────────────────
// TRADE JOURNAL VIEW
// ──────────────────────────────────────────────
function JournalView() {
  const { trades, updateTrade, setTrades } = useAppStore();
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [closeDialog, setCloseDialog] = useState<string | null>(null);
  const [closePrice, setClosePrice] = useState('');

  useEffect(() => {
    fetch('/api/trades')
      .then(r => r.ok ? r.json() : [])
      .then(data => { if (Array.isArray(data) && data.length > 0) setTrades(data); })
      .catch(() => {});
  }, [setTrades]);

  const filtered = trades.filter((t) => {
    if (filter === 'winning') return t.pnl > 0 && t.status !== 'open';
    if (filter === 'losing') return t.pnl <= 0 && t.status !== 'open';
    if (filter === 'open') return t.status === 'open';
    return true;
  });

  const handleClose = async () => {
    if (!closeDialog || !closePrice) return;
    const trade = trades.find((t) => t.id === closeDialog);
    if (!trade) return;
    const price = parseFloat(closePrice);
    const isLong = trade.direction === 'LONG';
    const pnlPercent = isLong ? ((price - trade.actualEntry) / trade.actualEntry) * trade.leverage * 100 : ((trade.actualEntry - price) / trade.actualEntry) * trade.leverage * 100;
    const pnl = (trade.positionSizeUSD * pnlPercent) / 100;

    const updated = { ...trade, exitPrice: price, pnl, pnlPercent, status: 'closed', closedAt: new Date().toISOString() };
    try {
      await fetch(`/api/trades/${trade.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
    } catch {}
    updateTrade(trade.id, updated);
    setCloseDialog(null);
    setClosePrice('');
    toast.success('Trade closed!');
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Trade Journal</h2>
        <span className="text-sm text-muted-foreground">{trades.length} total trades</span>
      </div>

      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="w-full grid grid-cols-4">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="winning">Winning</TabsTrigger>
          <TabsTrigger value="losing">Losing</TabsTrigger>
          <TabsTrigger value="open">Open</TabsTrigger>
        </TabsList>
      </Tabs>

      {filtered.length === 0 ? (
        <Card className="bg-surface border-border">
          <CardContent className="py-16 text-center">
            <BookOpen className="mx-auto size-12 text-muted-foreground/40 mb-4" />
            <p className="text-muted-foreground">No trades found.</p>
            <p className="text-sm text-muted-foreground mt-1">Start trading to build your journal.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((trade, i) => {
            const isExpanded = expandedId === trade.id;
            const isOpen = trade.status === 'open';
            return (
              <motion.div key={trade.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}>
                <Card className={`bg-surface border-border ${isOpen ? 'ring-1 ring-primary/30' : ''}`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold">{trade.asset}</span>
                        <Badge variant={trade.direction === 'LONG' ? 'default' : 'destructive'}>{trade.direction}</Badge>
                        {trade.strategyUsed && <Badge variant="outline" className="text-xs">{trade.strategyUsed}</Badge>}
                        {isOpen && <Badge variant="secondary" className="text-xs animate-pulse">OPEN</Badge>}
                      </div>
                      <span className={`font-bold ${trade.pnl > 0 ? 'text-profit' : trade.pnl < 0 ? 'text-loss' : 'text-muted-foreground'}`}>
                        {isOpen ? '—' : `${trade.pnl >= 0 ? '+' : ''}${formatCurrency(trade.pnl)}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mb-2">
                      <span>{formatDate(trade.createdAt)}</span>
                      <span>${trade.actualEntry.toFixed(2)} → {trade.exitPrice ? `$${trade.exitPrice.toFixed(2)}` : '—'}</span>
                      {!isOpen && <span className={trade.pnl >= 0 ? 'text-profit' : 'text-loss'}>{formatPercent(trade.pnlPercent)}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      {isOpen && (
                        <Button size="sm" variant="outline" onClick={() => setCloseDialog(trade.id)}>
                          <XCircle className="mr-1.5 size-3.5" /> Close Trade
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => setExpandedId(isExpanded ? null : trade.id)}>
                        {isExpanded ? 'Less' : 'Details'} <ChevronDown className={`ml-1 size-3.5 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                      </Button>
                    </div>
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <Separator className="my-3" />
                          <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                            <div><span className="text-muted-foreground text-xs">Entry Price</span><div className="font-medium">${trade.actualEntry.toFixed(2)}</div></div>
                            <div><span className="text-muted-foreground text-xs">Exit Price</span><div className="font-medium">{trade.exitPrice ? `$${trade.exitPrice.toFixed(2)}` : '—'}</div></div>
                            <div><span className="text-muted-foreground text-xs">Stop Loss</span><div className="font-medium text-loss">${trade.stopLoss.toFixed(2)}</div></div>
                            <div><span className="text-muted-foreground text-xs">Take Profit</span><div className="font-medium text-profit">${trade.takeProfit.toFixed(2)}</div></div>
                            <div><span className="text-muted-foreground text-xs">Position Size</span><div className="font-medium">{formatCurrency(trade.positionSizeUSD)}</div></div>
                            <div><span className="text-muted-foreground text-xs">Leverage</span><div className="font-medium">{trade.leverage}x</div></div>
                          </div>
                          <div className="space-y-2 text-sm">
                            {trade.reason && <div><span className="text-muted-foreground text-xs">Reason:</span><p className="mt-0.5">{trade.reason}</p></div>}
                            {trade.whatHappened && <div><span className="text-muted-foreground text-xs">What Happened:</span><p className="mt-0.5">{trade.whatHappened}</p></div>}
                            {trade.mistakes && <div><span className="text-muted-foreground text-xs">Mistakes:</span><p className="mt-0.5 text-loss">{trade.mistakes}</p></div>}
                            {trade.emotion && <div><span className="text-muted-foreground text-xs">Emotion:</span><p className="mt-0.5">{trade.emotion}</p></div>}
                            {trade.lessonsLearned && <div><span className="text-muted-foreground text-xs">Lessons Learned:</span><p className="mt-0.5 text-profit">{trade.lessonsLearned}</p></div>}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Close Trade Dialog */}
      <Dialog open={!!closeDialog} onOpenChange={(open) => { if (!open) setCloseDialog(null); }}>
        <DialogContent className="bg-surface border-border">
          <DialogHeader>
            <DialogTitle>Close Trade</DialogTitle>
            <DialogDescription>Enter the exit price to close this position.</DialogDescription>
          </DialogHeader>
          <Input
            type="number"
            placeholder="Exit price..."
            value={closePrice}
            onChange={(e) => setClosePrice(e.target.value)}
            className="bg-background"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setCloseDialog(null)}>Cancel</Button>
            <Button onClick={handleClose} disabled={!closePrice}>Close Trade</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ──────────────────────────────────────────────
// TRADING PLAN VIEW
// ──────────────────────────────────────────────
function PlanView() {
  const { profile, plan, setPlan } = useAppStore();
  const [loading, setLoading] = useState(!plan);

  useEffect(() => {
    if (!plan && profile) {
      fetch('/api/plan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ profile }) })
        .then(r => r.json())
        .then(d => { if (d) setPlan(d); setLoading(false); })
        .catch(() => setLoading(false));
    }
  }, [plan, profile, setPlan]);

  if (loading) {
    return (
      <div className="space-y-4">
        <h2 className="text-xl font-bold">Trading Plan</h2>
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  const p = plan;

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">Trading Plan</h2>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Expected Trades/Day', value: p?.expectedTrades || 3, icon: Activity },
          { label: 'Required Win Rate', value: `${p?.requiredWinRate || 55}%`, icon: Percent },
          { label: 'Daily Target', value: formatCurrency(p?.dailyTarget || 50), icon: Target },
          { label: 'Weekly Target', value: formatCurrency(p?.weeklyTarget || 250), icon: Trophy },
        ].map((m) => (
          <Card key={m.label} className="bg-surface border-border">
            <CardContent className="p-3 text-center">
              <m.icon className="mx-auto size-5 text-muted-foreground mb-1" />
              <div className="text-lg font-bold">{m.value}</div>
              <div className="text-xs text-muted-foreground">{m.label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Risk Management Rules */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="size-4 text-profit" /> Risk Management Rules
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="space-y-2">
            {(p?.riskRules || [
              `Risk no more than ${profile?.riskPerTrade || 2}% per trade`,
              `Maximum total drawdown: ${profile?.maxTotalLoss || 20}%`,
              `Always use stop-loss orders`,
              `Never risk more than ${profile?.leverage || 5}x leverage`,
              `Maximum 3 consecutive losses before taking a break`,
              'No revenge trading after losses',
            ]).map((rule: string, i: number) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-background/50 p-2.5">
                <CheckCircle2 className="size-4 text-profit shrink-0 mt-0.5" />
                <span className="text-sm">{rule}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Trading Schedule */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Clock className="size-4" /> Trading Schedule
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <p className="text-sm text-muted-foreground leading-relaxed">
            {p?.tradingSchedule || 'Trade during London session (8:00–12:00 UTC) and New York session (13:00–17:00 UTC). Avoid low-volume Asian session for major moves. Take breaks after 2 consecutive losses.'}
          </p>
        </CardContent>
      </Card>

      {/* Conditions to Avoid */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <AlertOctagon className="size-4 text-loss" /> Conditions to Avoid
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="space-y-2">
            {(p?.avoidConditions || [
              'Trading during high-impact news events',
              'Entering trades without a clear stop loss',
              'Over-leveraging beyond your comfort zone',
              'Trading when emotionally unstable or tired',
              'Chasing pumps or fomo entries',
            ]).map((item: string, i: number) => (
              <div key={i} className="flex items-start gap-2 rounded-lg bg-background/50 p-2.5">
                <XCircle className="size-4 text-loss shrink-0 mt-0.5" />
                <span className="text-sm">{item}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Overview */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileText className="size-4" /> Plan Overview
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <p className="text-sm text-muted-foreground leading-relaxed">
            This plan is designed for a {profile?.tradingStyle?.replace('_', ' ') || 'day trading'} approach with {profile?.leverage || 5}x leverage on {profile?.exchange || 'Binance'}.
            Target: grow {formatCurrency(profile?.accountBalance || 0)} to {formatCurrency(profile?.targetBalance || 0)} in {profile?.timelineDays || 90} days.
            Your mentor type is <span className="text-profit font-medium">{personalityOptions.find((p) => p.id === profile?.traderPersonality)?.label || 'Day Trader'}</span>.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

// ──────────────────────────────────────────────
// PERFORMANCE VIEW
// ──────────────────────────────────────────────
function PerformanceView() {
  const { performance, trades, calculatePerformance } = useAppStore();

  useEffect(() => {
    if (trades.length > 0 && !performance) calculatePerformance();
  }, [trades, performance, calculatePerformance]);

  const p = performance;
  const closedTrades = trades.filter((t) => t.status !== 'open');
  const wins = closedTrades.filter((t) => t.pnl > 0);
  const losses = closedTrades.filter((t) => t.pnl <= 0);

  // Build P&L chart data
  const chartData = (() => {
    const result: { index: number; pnl: number; trade: string }[] = [];
    let acc = 0;
    const reversed = closedTrades.slice().reverse();
    for (let i = 0; i < reversed.length; i++) {
      acc += reversed[i].pnl;
      result.push({ index: i + 1, pnl: parseFloat(acc.toFixed(2)), trade: reversed[i].asset });
    }
    return result;
  })();

  const suggestions = (() => {
    if (!p || p.totalTrades < 3) return [];
    const s: string[] = [];
    if (p.winRate < 45) s.push('Your win rate is below 45%. Consider being more selective with entries.');
    if (p.maxDrawdown > (performance?.totalPnl || 0) * 0.5) s.push('Your max drawdown is significant. Consider reducing position sizes.');
    if (p.currentStreak < -3) s.push('You are on a losing streak. Take a break and review your recent trades.');
    if (p.profitFactor < 1.2) s.push('Profit factor is low. Focus on letting winners run and cutting losers quickly.');
    if (s.length === 0) s.push('Great performance! Keep maintaining your discipline and risk management.');
    return s;
  })();

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">Performance</h2>

      {!p || closedTrades.length === 0 ? (
        <Card className="bg-surface border-border">
          <CardContent className="py-16 text-center">
            <PieChart className="mx-auto size-12 text-muted-foreground/40 mb-4" />
            <p className="text-muted-foreground">No completed trades yet.</p>
            <p className="text-sm text-muted-foreground mt-1">Close some trades to see performance data.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { label: 'Total Trades', value: p.totalTrades, color: 'text-foreground' },
              { label: 'Win Rate', value: `${p.winRate.toFixed(1)}%`, color: p.winRate >= 50 ? 'text-profit' : 'text-loss' },
              { label: 'Total P&L', value: formatCurrency(p.totalPnl), color: p.totalPnl >= 0 ? 'text-profit' : 'text-loss' },
              { label: 'Profit Factor', value: p.profitFactor === 999 ? '∞' : p.profitFactor.toFixed(2), color: p.profitFactor >= 1.5 ? 'text-profit' : 'text-warning' },
              { label: 'Max Drawdown', value: formatCurrency(p.maxDrawdown), color: 'text-loss' },
              { label: 'Best Streak', value: `${p.bestStreak}W`, color: 'text-profit' },
              { label: 'Worst Streak', value: `${p.worstStreak}L`, color: 'text-loss' },
              { label: 'Avg R:R', value: p.avgRR === 999 ? '∞' : p.avgRR.toFixed(2), color: p.avgRR >= 1.5 ? 'text-profit' : 'text-warning' },
            ].map((s) => (
              <Card key={s.label} className="bg-surface border-border">
                <CardContent className="p-3 text-center">
                  <div className={`text-xl font-bold ${s.color}`}>{s.value}</div>
                  <div className="text-xs text-muted-foreground">{s.label}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* P&L Chart */}
          <Card className="bg-surface border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <LineChart className="size-4" /> Cumulative P&L
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              {chartData.length > 1 ? (
                <ResponsiveContainer width="100%" height={220}>
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="pnlGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={p.totalPnl >= 0 ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'} stopOpacity={0.3} />
                        <stop offset="95%" stopColor={p.totalPnl >= 0 ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="oklch(1 0 0 / 6%)" />
                    <XAxis dataKey="index" stroke="oklch(0.5 0 0)" fontSize={10} />
                    <YAxis stroke="oklch(0.5 0 0)" fontSize={10} tickFormatter={(v) => `$${v}`} />
                    <RechartsTooltip
                      contentStyle={{ background: 'oklch(0.15 0.005 260)', border: '1px solid oklch(1 0 0 / 10%)', borderRadius: '8px', fontSize: '12px' }}
                      formatter={(value: number) => [`${formatCurrency(value)}`, 'Cumulative P&L']}
                    />
                    <Area type="monotone" dataKey="pnl" stroke={p.totalPnl >= 0 ? 'oklch(0.72 0.19 165)' : 'oklch(0.65 0.22 25)'} fill="url(#pnlGrad)" strokeWidth={2} />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-muted-foreground text-sm text-center py-8">Need more trades to show chart</p>
              )}
            </CardContent>
          </Card>

          {/* Win/Loss Distribution */}
          <Card className="bg-surface border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <BarChart3 className="size-4" /> Trade Distribution
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-profit">{wins.length} Wins</span>
                    <span className="text-loss">{losses.length} Losses</span>
                  </div>
                  <div className="h-4 rounded-full bg-muted overflow-hidden flex">
                    {closedTrades.length > 0 && (
                      <>
                        <div className="bg-profit h-full transition-all" style={{ width: `${(wins.length / closedTrades.length) * 100}%` }} />
                        <div className="bg-loss h-full transition-all" style={{ width: `${(losses.length / closedTrades.length) * 100}%` }} />
                      </>
                    )}
                  </div>
                </div>
              </div>
              {wins.length > 0 && (
                <div className="mt-3 text-sm text-muted-foreground">
                  Avg Win: <span className="text-profit font-medium">{formatCurrency(wins.reduce((s, t) => s + t.pnl, 0) / wins.length)}</span>
                  {' | '}
                  Avg Loss: <span className="text-loss font-medium">{formatCurrency(losses.length > 0 ? Math.abs(losses.reduce((s, t) => s + t.pnl, 0) / losses.length) : 0)}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Improvement Suggestions */}
          {suggestions.length > 0 && (
            <Card className="bg-surface border-border">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <LightbulbIcon className="size-4 text-warning" /> Improvement Suggestions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0 space-y-2">
                {suggestions.map((s, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-lg bg-background/50 p-2.5">
                    <Info className="size-4 text-warning shrink-0 mt-0.5" />
                    <span className="text-sm">{s}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}

// ──────────────────────────────────────────────
// SETTINGS VIEW
// ──────────────────────────────────────────────
function SettingsView() {
  const { profile, setProfile, setView } = useAppStore();
  const [form, setForm] = useState({
    currentBalance: profile?.currentBalance || 1000,
    targetBalance: profile?.targetBalance || 5000,
    timelineDays: profile?.timelineDays || 90,
    riskPerTrade: profile?.riskPerTrade || 2,
    maxTotalLoss: profile?.maxTotalLoss || 20,
    leverage: profile?.leverage || 5,
    exchange: profile?.exchange || 'binance',
    traderPersonality: profile?.traderPersonality || 'day_trader',
  });
  const [saving, setSaving] = useState(false);

  const update = (k: string, v: string | number) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const updated = {
        ...profile,
        ...form,
        accountBalance: form.currentBalance,
      };
      await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(updated) });
      setProfile(updated);
      toast.success('Settings saved!');
    } catch {
      toast.error('Failed to save settings');
    }
    setSaving(false);
  };

  const handleReset = () => {
    if (confirm('Are you sure you want to reset all data? This cannot be undone.')) {
      localStorage.removeItem('trading-mentor-store');
      window.location.reload();
    }
  };

  return (
    <div className="space-y-5">
      <h2 className="text-xl font-bold">Settings</h2>

      {/* Profile */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <DollarSign className="size-4" /> Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">Current Balance (USDT)</Label>
            <Input type="number" value={form.currentBalance} onChange={(e) => update('currentBalance', parseFloat(e.target.value) || 0)} className="bg-background" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Target Balance (USDT)</Label>
            <Input type="number" value={form.targetBalance} onChange={(e) => update('targetBalance', parseFloat(e.target.value) || 0)} className="bg-background" />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Timeline (Days)</Label>
            <Input type="number" value={form.timelineDays} onChange={(e) => update('timelineDays', parseInt(e.target.value) || 0)} className="bg-background" />
          </div>
        </CardContent>
      </Card>

      {/* Risk Preferences */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="size-4 text-profit" /> Risk Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-4">
          <div className="space-y-1.5">
            <Label className="flex justify-between text-xs"><span>Risk Per Trade</span><span className="text-profit font-bold">{form.riskPerTrade}%</span></Label>
            <Slider value={[form.riskPerTrade]} min={1} max={5} step={0.5} onValueChange={([v]) => update('riskPerTrade', v)} />
          </div>
          <div className="space-y-1.5">
            <Label className="flex justify-between text-xs"><span>Max Total Loss</span><span className="text-loss font-bold">{form.maxTotalLoss}%</span></Label>
            <Slider value={[form.maxTotalLoss]} min={10} max={50} step={5} onValueChange={([v]) => update('maxTotalLoss', v)} />
          </div>
          <div className="space-y-1.5">
            <Label className="flex justify-between text-xs"><span>Leverage</span><span className="text-warning font-bold">{form.leverage}x</span></Label>
            <Slider value={[form.leverage]} min={1} max={50} step={1} onValueChange={([v]) => update('leverage', v)} />
          </div>
        </CardContent>
      </Card>

      {/* Exchange */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Globe className="size-4" /> Exchange
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <Select value={form.exchange} onValueChange={(v) => update('exchange', v)}>
            <SelectTrigger className="bg-background"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="binance">Binance</SelectItem>
              <SelectItem value="bybit">Bybit</SelectItem>
              <SelectItem value="okx">OKX</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Trader Personality */}
      <Card className="bg-surface border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Brain className="size-4" /> Mentor Type
          </CardTitle>
        </CardHeader>
        <CardContent className="p-4 pt-0">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {personalityOptions.map((opt) => {
              const Icon = opt.icon;
              const isActive = form.traderPersonality === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={() => update('traderPersonality', opt.id)}
                  className={`flex items-center gap-2 rounded-lg p-2.5 text-left text-sm border-2 transition-all ${
                    isActive ? 'border-profit bg-profit/10' : 'border-transparent bg-background/50 hover:bg-surface-hover'
                  }`}
                >
                  <Icon className={`size-4 shrink-0 ${isActive ? 'text-profit' : 'text-muted-foreground'}`} />
                  <span className={isActive ? 'text-profit font-medium' : ''}>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex gap-3">
        <Button className="flex-1" onClick={handleSave} disabled={saving}>
          {saving ? <RefreshCw className="mr-2 size-4 animate-spin" /> : <CheckCircle2 className="mr-2 size-4" />}
          Save Changes
        </Button>
      </div>

      {/* Reset */}
      <Button variant="destructive" className="w-full" onClick={handleReset}>
        <Trash2 className="mr-2 size-4" /> Reset All Data
      </Button>

      {/* Disclaimer */}
      <Card className="bg-warning/5 border-warning/20">
        <CardContent className="p-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="size-4 text-warning shrink-0 mt-0.5" />
            <p className="text-xs text-muted-foreground leading-relaxed">
              Trading crypto futures is extremely risky and may result in the loss of all your capital. This app provides educational guidance and mentorship, not guaranteed profits. Past performance does not guarantee future results. Always trade responsibly and never risk money you cannot afford to lose.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ──────────────────────────────────────────────
// TRADE DETAIL VIEW
// ──────────────────────────────────────────────
function TradeDetailView() {
  const { selectedTradeId, trades, setView, setSelectedTradeId } = useAppStore();
  const trade = trades.find((t) => t.id === selectedTradeId);

  if (!trade) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <p className="text-muted-foreground">Trade not found</p>
        <Button variant="outline" className="mt-4" onClick={() => setView('journal')}>Back to Journal</Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => { setView('journal'); setSelectedTradeId(null); }}>
          <ArrowLeft className="size-5" />
        </Button>
        <h2 className="text-xl font-bold">{trade.asset} — {trade.direction}</h2>
        <Badge variant={trade.direction === 'LONG' ? 'default' : 'destructive'}>{trade.direction}</Badge>
        <Badge variant={trade.status === 'open' ? 'secondary' : 'outline'}>{trade.status}</Badge>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="bg-surface border-border"><CardContent className="p-3"><div className="text-xs text-muted-foreground">Entry</div><div className="font-bold">${trade.actualEntry.toFixed(2)}</div></CardContent></Card>
        <Card className="bg-surface border-border"><CardContent className="p-3"><div className="text-xs text-muted-foreground">Exit</div><div className="font-bold">{trade.exitPrice ? `$${trade.exitPrice.toFixed(2)}` : '—'}</div></CardContent></Card>
        <Card className="bg-surface border-border"><CardContent className="p-3"><div className="text-xs text-muted-foreground">P&L</div><div className={`font-bold ${trade.pnl >= 0 ? 'text-profit' : 'text-loss'}`}>{trade.pnl >= 0 ? '+' : ''}{formatCurrency(trade.pnl)}</div></CardContent></Card>
        <Card className="bg-surface border-border"><CardContent className="p-3"><div className="text-xs text-muted-foreground">R:R</div><div className="font-bold">{trade.pnlPercent >= 0 ? '+' : ''}{trade.pnlPercent.toFixed(2)}%</div></CardContent></Card>
      </div>

      <Card className="bg-surface border-border">
        <CardContent className="p-4 space-y-3">
          {trade.reason && <div><span className="text-xs text-muted-foreground">Reason:</span><p className="text-sm mt-0.5">{trade.reason}</p></div>}
          {trade.whatHappened && <div><span className="text-xs text-muted-foreground">What Happened:</span><p className="text-sm mt-0.5">{trade.whatHappened}</p></div>}
          {trade.mistakes && <div><span className="text-xs text-muted-foreground">Mistakes:</span><p className="text-sm mt-0.5 text-loss">{trade.mistakes}</p></div>}
          {trade.emotion && <div><span className="text-xs text-muted-foreground">Emotion:</span><p className="text-sm mt-0.5">{trade.emotion}</p></div>}
          {trade.lessonsLearned && <div><span className="text-xs text-muted-foreground">Lessons Learned:</span><p className="text-sm mt-0.5 text-profit">{trade.lessonsLearned}</p></div>}
          {trade.strategyUsed && <div><span className="text-xs text-muted-foreground">Strategy:</span><Badge variant="outline" className="ml-2">{trade.strategyUsed}</Badge></div>}
        </CardContent>
      </Card>
    </div>
  );
}

// ──────────────────────────────────────────────
// MAIN APP COMPONENT
// ──────────────────────────────────────────────
export default function Home() {
  const currentView = useAppStore((s) => s.currentView);
  const loadProfile = useAppStore((s) => s.loadProfile);
  const calculatePerformance = useAppStore((s) => s.calculatePerformance);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    calculatePerformance();
  }, [calculatePerformance]);

  // Onboarding views
  if (currentView === 'onboarding') {
    return <OnboardingWizard />;
  }

  const renderView = () => {
    switch (currentView) {
      case 'dashboard': return <DashboardView />;
      case 'analysis': return <AnalysisView />;
      case 'setups': return <SetupsView />;
      case 'journal': return <JournalView />;
      case 'plan': return <PlanView />;
      case 'performance': return <PerformanceView />;
      case 'settings': return <SettingsView />;
      case 'trade-detail': return <TradeDetailView />;
      default: return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <main className="md:ml-64 px-4 py-6 pb-24 md:pb-6 max-w-5xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>
      <BottomBar />

      {/* Global Footer */}
      <footer className="fixed bottom-14 md:bottom-0 left-0 md:left-64 right-0 z-20 bg-background/80 backdrop-blur-sm border-t border-border px-4 py-2 hidden md:block">
        <p className="text-xs text-muted-foreground text-center">
          Trading crypto futures is extremely risky. This app provides guidance, not guaranteed profits. Past performance does not guarantee future results.
        </p>
      </footer>
    </div>
  );
}
