'use client';

import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { fmt, fmtVolume } from './helpers';

export function IndicatorGrid({ indicators }: { indicators: any }) {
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
        <div key={it.label} className={`rounded-md px-2 py-1.5 text-center transition-colors ${it.warn ? 'bg-warning/10 border border-warning/20' : 'bg-surface hover:bg-surface-hover'}`}>
          <div className="text-[10px] text-muted-foreground">{it.label}</div>
          <div className={`text-xs font-mono font-semibold ${it.warn ? 'text-warning' : 'text-foreground'}`}>{it.value}</div>
        </div>
      ))}
    </div>
  );
}
