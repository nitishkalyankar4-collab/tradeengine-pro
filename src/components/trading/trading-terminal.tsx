'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Timer, ArrowUp, ArrowDown, Activity, Settings, ArrowLeft, Clock, Wifi } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { safeFetch, fmt, fmtK, fmtVolume, fmtSessionTime, fmtTime } from './helpers';
import { useSessionTimer } from './session-timer';
import { MarketTickerStrip } from './market-ticker';
import { TerminalHeader } from './terminal-header';
import { TerminalTabBar } from './terminal-tab-bar';
import { ChartTab } from './chart-tab';
import { SignalsTab } from './signals-tab';
import { AnalysisTab } from './analysis-tab';
import { RiskTab } from './risk-tab';
import { PerformanceTab } from './performance-tab';
import { JournalTab } from './journal-tab';

// ──────────────────────────────────────────────────────────────
// TRADING TERMINAL (MAIN VIEW)
// ──────────────────────────────────────────────────────────────
export function TradingTerminal() {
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
  const signals = useAppStore((s) => s.signals);
  const high24h = useAppStore((s) => s.high24h);
  const low24h = useAppStore((s) => s.low24h);
  const volume24h = useAppStore((s) => s.volume24h);
  const [lastFetch, setLastFetch] = useState(0);
  const mountedRef = useRef(true);
  const sessionSeconds = useSessionTimer();
  const [currentTime, setCurrentTime] = useState('');

  // Connection quality derived from lastFetch without setState in effect
  const connectionQuality = useMemo<'good' | 'moderate' | 'poor'>(() => {
    if (lastFetch <= 0) return 'good';
    const age = Date.now() - lastFetch;
    if (age < 20000) return 'good';
    if (age < 60000) return 'moderate';
    return 'poor';
  }, [lastFetch]);

  // Update clock every second
  useEffect(() => {
    const updateClock = () => {
      setCurrentTime(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }));
    };
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  // Apply market data from API response
  const applyMarketData = useCallback((data: any) => {
    if (!mountedRef.current || !data || data._degraded) return;
    if (data.candles) setCandles(data.candles);
    if (data.currentPrice) setCurrentPrice(data.currentPrice);
    if (data.change24h !== undefined) setPriceChange24h(data.change24h);
    if (data.indicators) setIndicators(data.indicators);
    if (data.orderBook) setOrderBook(data.orderBook.bids || [], data.orderBook.asks || []);
    if (data.high24h !== undefined) setHigh24h(data.high24h);
    if (data.low24h !== undefined) setLow24h(data.low24h);
    if (data.volume24h !== undefined) setVolume24h(data.volume24h);
    setLastFetch(Date.now());
  }, [setCandles, setCurrentPrice, setPriceChange24h, setIndicators, setOrderBook, setHigh24h, setLow24h, setVolume24h]);

  // Fetch market data with silent retry
  const fetchMarketData = useCallback(async () => {
    try {
      const res = await safeFetch(`/api/engine/market-data?symbol=${selectedSymbol}&timeframe=${selectedTimeframe}&count=200`);
      if (!res || !res.ok) return;
      const data = await res.json();
      applyMarketData(data);
    } catch { /* silent - retry on next interval */ }
  }, [selectedSymbol, selectedTimeframe, applyMarketData]);

  const fetchRisk = useCallback(async () => {
    try {
      const res = await safeFetch('/api/engine/risk');
      if (!res || !res.ok) return;
      const data = await res.json();
      if (mountedRef.current) setRisk(data);
    } catch { /* silent */ }
  }, [setRisk]);

  const fetchPerformance = useCallback(async () => {
    try {
      const res = await safeFetch('/api/engine/performance');
      if (!res || !res.ok) return;
      const data = await res.json();
      if (mountedRef.current) setPerformance(data);
    } catch { /* silent */ }
  }, [setPerformance]);

  const fetchStrategies = useCallback(async () => {
    try {
      const res = await safeFetch(`/api/engine/strategies?symbol=${selectedSymbol}&timeframe=${selectedTimeframe}`);
      if (!res || !res.ok) return;
      const data = await res.json();
      if (mountedRef.current && data.signals) setSignals(data.signals);
    } catch { /* silent */ }
  }, [selectedSymbol, selectedTimeframe, setSignals]);

  // Initial fetch on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    mountedRef.current = true;

    const init = async () => {
      const marketRes = await safeFetch(`/api/engine/market-data?symbol=${selectedSymbol}&timeframe=${selectedTimeframe}&count=200`);
      if (marketRes && marketRes.ok) {
        try { applyMarketData(await marketRes.json()); } catch { /* silent */ }
      }
      const riskRes = await safeFetch('/api/engine/risk');
      if (riskRes && riskRes.ok) {
        try { const d = await riskRes.json(); if (mountedRef.current) setRisk(d); } catch { /* silent */ }
      }
      const perfRes = await safeFetch('/api/engine/performance');
      if (perfRes && perfRes.ok) {
        try { const d = await perfRes.json(); if (mountedRef.current) setPerformance(d); } catch { /* silent */ }
      }
      const stratRes = await safeFetch(`/api/engine/strategies?symbol=${selectedSymbol}&timeframe=${selectedTimeframe}`);
      if (stratRes && stratRes.ok) {
        try { const d = await stratRes.json(); if (mountedRef.current && d.signals) setSignals(d.signals); } catch { /* silent */ }
      }
    };
    init();

    return () => { mountedRef.current = false; };
  }, []);

  // Engine status
  const engineReadyRef = useRef(false);
  useEffect(() => {
    setEngine({ status: 'RUNNING', connected: true, uptime: Date.now(), marketRegime: 'QUIET' });
    engineReadyRef.current = true;
  }, [setEngine]);

  // Real-time market data refresh every 15s
  useEffect(() => {
    const interval = setInterval(() => { fetchMarketData(); }, 15000);
    return () => clearInterval(interval);
  }, [fetchMarketData]);

  // Strategies refresh every 30s
  useEffect(() => {
    if (!engineReadyRef.current) return;
    fetchStrategies();
    const interval = setInterval(() => { fetchStrategies(); }, 30000);
    return () => clearInterval(interval);
  }, [fetchStrategies]);

  // Risk refresh every 60s
  useEffect(() => {
    if (!engineReadyRef.current) return;
    fetchRisk();
    const interval = setInterval(() => { fetchRisk(); }, 60000);
    return () => clearInterval(interval);
  }, [fetchRisk]);

  // Performance refresh every 120s
  useEffect(() => {
    if (!engineReadyRef.current) return;
    fetchPerformance();
    const interval = setInterval(() => { fetchPerformance(); }, 120000);
    return () => clearInterval(interval);
  }, [fetchPerformance]);

  return (
    <div className="flex flex-col h-screen bg-background">
      <MarketTickerStrip />
      <TerminalHeader />
      <TerminalTabBar signalCount={signals.length} />
      <div className="flex-1 overflow-hidden p-2 sm:p-3">
        {terminalTab === 'chart' && <ChartTab />}
        {terminalTab === 'signals' && <SignalsTab />}
        {terminalTab === 'analysis' && <AnalysisTab />}
        {terminalTab === 'risk' && <RiskTab />}
        {terminalTab === 'performance' && <PerformanceTab />}
        {terminalTab === 'journal' && <JournalTab />}
      </div>
      {/* Status bar with session timer */}
      <div className="flex items-center justify-between px-3 py-1 frosted-glass text-[10px] text-muted-foreground shrink-0">
        <div className="flex items-center gap-3">
          {/* Connection quality indicator */}
          <span className="flex items-center gap-1.5" title={`Connection: ${connectionQuality}`}>
            <Wifi className="size-2.5" />
            <span className={`connection-dot connection-${connectionQuality}`} />
          </span>
          <span className="flex items-center gap-1">
            <Timer className="size-2.5" />
            <span className="font-mono">Session: {fmtSessionTime(sessionSeconds)}</span>
          </span>
          <span>Symbol: <span className="text-foreground font-mono">{selectedSymbol}</span></span>
          <span className="hidden sm:inline">TF: <span className="text-foreground font-mono">{selectedTimeframe}</span></span>
          <span className="hidden sm:inline">Candles: <span className="text-foreground font-mono">{candles.length}</span></span>
          {high24h > 0 && (
            <span className="hidden md:inline flex items-center gap-1">
              <ArrowUp className="size-2.5 text-profit" /> H: <span className="text-foreground font-mono">{high24h > 100 ? fmtK(high24h).replace('$', '$') : `$${fmt(high24h, 3)}`}</span>
            </span>
          )}
          {low24h > 0 && (
            <span className="hidden md:inline flex items-center gap-1">
              <ArrowDown className="size-2.5 text-loss" /> L: <span className="text-foreground font-mono">{low24h > 100 ? fmtK(low24h).replace('$', '$') : `$${fmt(low24h, 3)}`}</span>
            </span>
          )}
          {volume24h > 0 && (
            <span className="hidden lg:inline flex items-center gap-1">
              <Activity className="size-2.5" /> Vol: <span className="text-foreground font-mono">{fmtVolume(volume24h)}</span>
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {/* Compact real-time clock */}
          <span className="flex items-center gap-1">
            <Clock className="size-2.5" />
            <span className="font-mono text-foreground">{currentTime}</span>
          </span>
          <span className="hidden sm:inline">Last update: {lastFetch > 0 ? fmtTime(lastFetch) : '—'}</span>
          {/* BINANCE label with subtle green glow */}
          <span className="flex items-center gap-1 font-semibold">
            <span className="size-1.5 rounded-full bg-profit animate-pulse" />
            <span className="text-profit" style={{ textShadow: '0 0 8px oklch(0.72 0.19 165 / 50%)' }}>BINANCE</span>
          </span>
        </div>
      </div>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────
// SETTINGS VIEW
// ──────────────────────────────────────────────────────────────
export function SettingsView() {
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
          <Button variant="ghost" size="sm" onClick={() => setView('terminal')} className="interactive-hover"><ArrowLeft className="size-4 mr-1" /> Terminal</Button>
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
