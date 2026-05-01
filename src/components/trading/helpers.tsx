import React from 'react';
import {
  TrendingUp, GitBranch, Zap, Brain,
} from 'lucide-react';

// ──────────────────────────────────────────────────────────────
// FORMATTER HELPERS
// ──────────────────────────────────────────────────────────────
export function fmt(n: number, dec = 2): string { return n.toFixed(dec); }

export function fmtK(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1_000) return `$${(n / 1_000).toFixed(2)}K`;
  return `$${n.toFixed(2)}`;
}

export function fmtPct(n: number): string { return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`; }

export function fmtTime(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function fmtDateTime(iso: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + new Date(iso).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

export function fmtHoldTime(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function fmtVolume(v: number): string {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(1)}K`;
  return v.toFixed(1);
}

export function fmtSessionTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ──────────────────────────────────────────────────────────────
// SAFE FETCH WRAPPER
// ──────────────────────────────────────────────────────────────
export async function safeFetch(url: string, retries = 1): Promise<Response | null> {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url);
      return res;
    } catch {
      if (attempt === retries) return null;
      await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return null;
}

// ──────────────────────────────────────────────────────────────
// CONSTANTS
// ──────────────────────────────────────────────────────────────
export const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'] as const;
export const TIMEFRAMES = ['1m', '5m', '15m', '1h', '4h', '1D'] as const;

export const STRATEGY_LABELS: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  trend_following: { label: 'Trend Following', color: 'text-blue-400', icon: <TrendingUp className="size-4" /> },
  mean_reversion: { label: 'Mean Reversion', color: 'text-purple-400', icon: <GitBranch className="size-4" /> },
  breakout: { label: 'Breakout', color: 'text-orange-400', icon: <Zap className="size-4" /> },
  smc: { label: 'Smart Money', color: 'text-cyan-400', icon: <Brain className="size-4" /> },
};

export const QUALITY_COLORS: Record<string, string> = {
  'A+': 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'A': 'bg-blue-500/20 text-blue-300 border-blue-500/30',
  'B': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'C': 'bg-red-500/20 text-red-300 border-red-500/30',
};

export const REGIME_COLORS: Record<string, string> = {
  TRENDING: 'bg-blue-500/20 text-blue-300',
  RANGING: 'bg-gray-500/20 text-gray-300',
  VOLATILE: 'bg-red-500/20 text-red-300',
  QUIET: 'bg-green-500/20 text-green-300',
};
