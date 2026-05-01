'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CandlestickChart, Activity, Shield, Brain, BarChart2,
  ArrowRight, ArrowLeft, Target, DollarSign, Zap, Flame, Waves,
  ShieldCheck, CheckCircle2, RefreshCw, Play, SkipForward,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { fmtK } from './helpers';

// ──────────────────────────────────────────────────────────────
// ONBOARDING STEP 0 — Welcome
// ──────────────────────────────────────────────────────────────
function OnboardingWelcome() {
  const handleNext = () => {
    useAppStore.setState({ onboardingStep: 1 as const });
  };

  const handleSkip = () => {
    const defaultProfile = {
      accountBalance: 10000,
      targetBalance: 50000,
      timelineDays: 90,
      riskPerTrade: 2,
      maxTotalLoss: 15,
      tradesPerDay: 5,
      tradingStyle: 'day_trading',
      experienceLevel: 'intermediate',
      exchange: 'binance',
      leverage: 3,
      emotionalTolerance: 'moderate',
      traderPersonality: 'day_trader',
      preferredCoins: '["BTCUSDT","ETHUSDT","SOLUSDT"]',
      onboardingComplete: true,
      currentBalance: 10000,
    };
    useAppStore.setState({
      currentView: 'terminal' as const,
      profile: defaultProfile as any,
    });
    toast.success('Trading engine initialized with defaults!');
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.3 }}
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
            <div key={f.title} className="interactive-hover flex items-start gap-2 rounded-lg bg-surface p-3 text-left">
              <div className="shrink-0">{f.icon}</div>
              <div><div className="font-semibold">{f.title}</div><div className="text-xs text-muted-foreground">{f.desc}</div></div>
            </div>
          ))}
        </div>
        <Button size="lg" className="mt-4 w-full text-base font-semibold" onClick={handleNext}>
          Get Started <ArrowRight className="ml-2 size-5" />
        </Button>
        <button onClick={handleSkip} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors mx-auto">
          <SkipForward className="size-3" /> Skip setup — go to terminal
        </button>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ONBOARDING STEP 1 — Account Setup
// ──────────────────────────────────────────────────────────────
function OnboardingSetup() {
  const onboardingData = useAppStore((s) => s.onboardingData);
  const [form, setForm] = useState({
    accountBalance: onboardingData.accountBalance || 1000,
    targetBalance: onboardingData.targetBalance || 5000,
    riskPerTrade: onboardingData.riskPerTrade || 1,
    traderPersonality: onboardingData.traderPersonality || '',
  });
  const upd = (k: keyof typeof form, v: number | string) => setForm((p) => ({ ...p, [k]: v }));
  const canContinue = form.accountBalance > 0 && form.targetBalance > form.accountBalance && form.riskPerTrade > 0 && !!form.traderPersonality;

  const personalities = [
    { id: 'conservative', label: 'Conservative', icon: Shield, desc: 'Capital preservation first' },
    { id: 'day_trader', label: 'Day Trader', icon: Zap, desc: 'Intraday, multiple entries' },
    { id: 'swing', label: 'Swing Trader', icon: Waves, desc: 'Hold for days/weeks' },
    { id: 'aggressive', label: 'Aggressive', icon: Flame, desc: 'High risk, high reward' },
    { id: 'smc', label: 'SMC Trader', icon: Brain, desc: 'Institutional concepts' },
    { id: 'risk_manager', label: 'Risk Manager', icon: ShieldCheck, desc: 'Mathematical approach' },
  ];

  const handleContinue = () => {
    if (!canContinue) return;
    useAppStore.setState({
      onboardingStep: 2 as const,
      onboardingData: { ...useAppStore.getState().onboardingData, ...form },
    });
  };

  const handleBack = () => {
    useAppStore.setState({ onboardingStep: 0 as const });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.3 }}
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
                    className={`interactive-hover flex items-center gap-2 rounded-lg p-3 text-left text-sm border transition-all ${active ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface text-muted-foreground'}`}>
                    <Icon className="size-4 shrink-0" />
                    <div><div className="font-medium">{p.label}</div><div className="text-xs opacity-70">{p.desc}</div></div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="flex-1" onClick={handleBack}><ArrowLeft className="mr-2 size-4" /> Back</Button>
          <Button className={`flex-1 ${!canContinue ? 'opacity-50 cursor-not-allowed' : ''}`} onClick={handleContinue}>Continue <ArrowRight className="ml-2 size-4" /></Button>
        </div>
      </motion.div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// ONBOARDING STEP 2 — Launch
// ──────────────────────────────────────────────────────────────
function OnboardingLaunch() {
  const onboardingData = useAppStore((s) => s.onboardingData);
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
    useAppStore.setState({ currentView: 'terminal' as const, profile: profile as any });
    toast.success('Trading engine initialized!');
  };

  const handleBack = () => {
    useAppStore.setState({ onboardingStep: 1 as const });
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} transition={{ duration: 0.3 }}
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
          <Button variant="outline" className="flex-1" onClick={handleBack}>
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
export function OnboardingWizard() {
  const step = useAppStore((s) => s.onboardingStep);
  return (
    <AnimatePresence mode="wait">
      {step === 0 && <OnboardingWelcome key="s0" />}
      {step === 1 && <OnboardingSetup key="s1" />}
      {step === 2 && <OnboardingLaunch key="s2" />}
    </AnimatePresence>
  );
}
