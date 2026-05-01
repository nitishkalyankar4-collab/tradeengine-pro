'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { Brain, Zap, TrendingUp, TrendingDown, Activity, Target, AlertTriangle } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { safeFetch } from './helpers';

export interface AIAnalysis {
  trend: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  summary: string;
  support: number[];
  resistance: number[];
  recommendations: string[];
  analysis: string;
}

export function mapApiResponse(raw: any): AIAnalysis {
  const keyLevels = raw.keyLevels || {};
  const support = Array.isArray(keyLevels.support)
    ? keyLevels.support.map((s: any) => parseFloat(String(s))).filter((n: number) => !isNaN(n))
    : [];
  const resistance = Array.isArray(keyLevels.resistance)
    ? keyLevels.resistance.map((s: any) => parseFloat(String(s))).filter((n: number) => !isNaN(n))
    : [];
  return {
    trend: ['bullish', 'bearish', 'neutral'].includes(raw.trend) ? raw.trend : 'neutral',
    confidence: typeof raw.confidence === 'number' ? Math.round(raw.confidence * 100) : 50,
    summary: raw.recommendation || raw.analysis?.slice(0, 120) || 'Analysis generated.',
    support,
    resistance,
    recommendations: raw.recommendation ? raw.recommendation.split(/\.(?:\s|$)/).filter(Boolean).map((s: string) => s.trim()) : [],
    analysis: raw.analysis || 'No analysis available.',
  };
}

export function AnalysisTab() {
  const selectedSymbol = useAppStore((s) => s.selectedSymbol);
  const selectedTimeframe = useAppStore((s) => s.selectedTimeframe);
  const indicators = useAppStore((s) => s.indicators);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasAutoFetched = useRef(false);

  const generateAnalysis = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await safeFetch('/api/ai-analysis');
      if (!res) throw new Error('Network unavailable');
      const body = JSON.stringify({ symbol: selectedSymbol, timeframe: selectedTimeframe, indicators });
      const postRes = await fetch('/api/ai-analysis', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (!postRes.ok) throw new Error(`Server returned ${postRes.status}`);
      const data = await postRes.json();
      setAnalysis(mapApiResponse(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate analysis');
      toast.error('Analysis failed');
    } finally {
      setLoading(false);
    }
  }, [selectedSymbol, selectedTimeframe, indicators]);

  useEffect(() => {
    if (!hasAutoFetched.current) {
      hasAutoFetched.current = true;
      generateAnalysis();
    }
  }, [generateAnalysis]);

  const trendColor = analysis?.trend === 'bullish' ? 'text-profit bg-profit/10 border-profit/30'
    : analysis?.trend === 'bearish' ? 'text-loss bg-loss/10 border-loss/30'
    : 'text-muted-foreground bg-muted border-border';

  return (
    <div className="space-y-4 h-full overflow-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Brain className="size-4 text-purple-400" />
          <span className="text-sm font-semibold">AI Market Analysis</span>
        </div>
        <Button size="sm" onClick={generateAnalysis} disabled={loading}>
          {loading ? <Zap className="size-3.5 mr-1.5 animate-spin" /> : <Zap className="size-3.5 mr-1.5" />}
          {loading ? 'Analyzing...' : 'Generate Analysis'}
        </Button>
      </div>

      {loading && !analysis && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-32 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-48 rounded-lg" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
      )}

      {error && (
        <Card className="bg-loss/5 border-loss/20">
          <CardContent className="p-4 flex items-center gap-3">
            <AlertTriangle className="size-5 text-loss shrink-0" />
            <div>
              <p className="text-sm font-medium text-loss">Analysis Failed</p>
              <p className="text-xs text-muted-foreground mt-0.5">{error}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {analysis && !loading && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Card className="bg-surface border-border">
              <CardContent className="p-4 space-y-3">
                <div className="text-xs text-muted-foreground font-medium">Market Trend</div>
                <Badge className={`${trendColor} text-sm font-bold px-3 py-1 border capitalize`}>
                  {analysis.trend === 'bullish' && <TrendingUp className="size-3.5 mr-1.5" />}
                  {analysis.trend === 'bearish' && <TrendingDown className="size-3.5 mr-1.5" />}
                  {analysis.trend}
                </Badge>
                <p className="text-sm text-muted-foreground leading-relaxed">{analysis.summary}</p>
              </CardContent>
            </Card>
            <Card className="bg-surface border-border">
              <CardContent className="p-4 space-y-3">
                <div className="text-xs text-muted-foreground font-medium">Confidence Level</div>
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <Progress value={analysis.confidence} className="h-3" />
                  </div>
                  <span className="text-lg font-bold font-mono text-foreground">{analysis.confidence}%</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {analysis.confidence >= 75 ? 'Strong conviction — multiple indicators aligned' :
                   analysis.confidence >= 50 ? 'Moderate conviction — mixed signals present' :
                   'Low conviction — high uncertainty in current conditions'}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card className="bg-surface border-border">
            <CardHeader className="p-3 pb-2">
              <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                <Target className="size-3.5" /> Key Levels
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">Support</div>
                  {(analysis.support || []).map((level, i) => (
                    <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-profit/5 border border-profit/10 interactive-hover">
                      <span className="text-xs text-profit font-medium">S{i + 1}</span>
                      <span className="text-sm font-mono font-bold text-profit">
                        ${level > 100 ? level.toLocaleString('en-US', { maximumFractionDigits: 1 }) : level.toFixed(3)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider">Resistance</div>
                  {(analysis.resistance || []).map((level, i) => (
                    <div key={i} className="flex items-center justify-between px-3 py-2 rounded-lg bg-loss/5 border border-loss/10 interactive-hover">
                      <span className="text-xs text-loss font-medium">R{i + 1}</span>
                      <span className="text-sm font-mono font-bold text-loss">
                        ${level > 100 ? level.toLocaleString('en-US', { maximumFractionDigits: 1 }) : level.toFixed(3)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-surface border-border">
            <CardHeader className="p-3 pb-2">
              <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                <Activity className="size-3.5" /> Detailed Analysis
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 pt-0">
              <div className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">{analysis.analysis}</div>
            </CardContent>
          </Card>

          {analysis.recommendations.length > 0 && (
            <Card className="bg-surface border-border">
              <CardHeader className="p-3 pb-2">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <Zap className="size-3.5" /> Strategy Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent className="p-3 pt-0 space-y-2">
                {analysis.recommendations.map((rec, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm">
                    <span className="text-primary font-bold mt-0.5">→</span>
                    <span className="text-muted-foreground">{rec}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </motion.div>
      )}
    </div>
  );
}
