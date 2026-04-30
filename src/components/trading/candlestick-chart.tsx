'use client';

import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { type Candle } from '@/lib/store';
import { Skeleton } from '@/components/ui/skeleton';
import { computeEmaArray, computeBBArray, niceScale } from './chart-helpers';
import { fmt, fmtTime, fmtVolume } from './helpers';

export function CandlestickChartPanel({ candles, indicators, showEMA, showBollinger, showVolume }: {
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
