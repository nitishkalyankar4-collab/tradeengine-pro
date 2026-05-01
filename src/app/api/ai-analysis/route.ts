import { NextResponse } from 'next/server';
import OpenAI from 'openai';

// ─── In-memory cache with 5-minute TTL ───
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

const cache = new Map<string, { data: AnalysisResponse; ts: number }>();

function getCached(key: string): AnalysisResponse | null {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < CACHE_TTL_MS) {
    return entry.data;
  }
  cache.delete(key);
  return null;
}

function setCache(key: string, data: AnalysisResponse): void {
  cache.set(key, { data, ts: Date.now() });
}

// ─── OpenAI Client ───
function getOpenAIClient(): OpenAI {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY is not configured');
  }
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

// ─── Types ───
interface AnalysisRequest {
  symbol: string;
  timeframe: string;
  indicators?: Record<string, number>;
}

interface AnalysisResponse {
  analysis: string;
  trend: 'bullish' | 'bearish' | 'neutral';
  confidence: number;
  keyLevels: {
    support: string[];
    resistance: string[];
  };
  recommendation: string;
}

// ─── System prompt for market analysis ───
const SYSTEM_PROMPT = `You are an expert institutional crypto trading analyst specializing in Smart Money Concepts (SMC), ICT methodology, and quantitative technical analysis. You have deep expertise in:
- Market structure analysis (Break of Structure, Change of Character)
- Order blocks, Fair Value Gaps, and liquidity concepts
- Multi-timeframe confluence analysis
- Risk management and position sizing
- Momentum and volatility analysis using indicators (RSI, MACD, ADX, ATR, Bollinger Bands, etc.)

You MUST respond with valid JSON only. No markdown, no code blocks, no extra text — just raw JSON.

Respond with this exact structure:
{
  "analysis": "A concise 3-5 sentence market analysis covering the current market state, momentum, and key observations",
  "trend": "bullish" | "bearish" | "neutral",
  "confidence": <number from 0.0 to 1.0>,
  "keyLevels": {
    "support": ["<price level 1 as string>", "<price level 2 as string>", "<price level 3 as string>"],
    "resistance": ["<price level 1 as string>", "<price level 2 as string>", "<price level 3 as string>"]
  },
  "recommendation": "A concise 2-3 sentence actionable trading recommendation including entry/exit strategy and risk management"
}

Rules:
- trend must be exactly one of: "bullish", "bearish", "neutral"
- confidence must be between 0.0 and 1.0
- Provide 2-4 key support levels and 2-4 key resistance levels as string numbers (e.g. "65432.50")
- Keep analysis and recommendation professional and actionable
- Always mention risk management in the recommendation
- Base your analysis on the provided technical indicators
- If indicators are not provided, give a general qualitative analysis`;

// ─── Build the user prompt from indicators ───
function buildUserPrompt(symbol: string, timeframe: string, indicators?: Record<string, number>): string {
  let prompt = `Analyze the following cryptocurrency market data and provide a comprehensive market analysis.

Symbol: ${symbol}
Timeframe: ${timeframe}
Timestamp: ${new Date().toISOString()}`;

  if (indicators && Object.keys(indicators).length > 0) {
    prompt += `\n\nCurrent Technical Indicators:`;
    for (const [key, value] of Object.entries(indicators)) {
      prompt += `\n- ${key}: ${typeof value === 'number' ? value.toFixed(2) : value}`;
    }

    // Add qualitative interpretation hints
    const rsi = indicators.rsi14 ?? indicators.rsi21;
    const macdHist = indicators.macdHistogram;
    const adx = indicators.adx;
    const atr14 = indicators.atr14;
    const ema9 = indicators.ema9;
    const ema50 = indicators.ema50;
    const ema200 = indicators.ema200;
    const bbPctB = indicators.bollingerPctB;
    const stochK = indicators.stochasticK;
    const stochD = indicators.stochasticD;
    const vwap = indicators.vwap;

    prompt += '\n\nKey observations for context:';
    if (rsi !== undefined) {
      if (rsi > 70) prompt += '\n- RSI is in overbought territory (>70)';
      else if (rsi < 30) prompt += '\n- RSI is in oversold territory (<30)';
      else prompt += '\n- RSI is in neutral zone';
    }
    if (macdHist !== undefined) {
      prompt += macdHist > 0
        ? '\n- MACD histogram is positive (bullish momentum)'
        : '\n- MACD histogram is negative (bearish momentum)';
    }
    if (adx !== undefined) {
      prompt += adx > 25
        ? '\n- ADX indicates a trending market (strong directional movement)'
        : '\n- ADX indicates a ranging/weak trend market';
    }
    if (ema9 !== undefined && ema50 !== undefined) {
      prompt += ema9 > ema50
        ? '\n- Short-term EMA (9) above medium-term EMA (50) — bullish alignment'
        : '\n- Short-term EMA (9) below medium-term EMA (50) — bearish alignment';
    }
    if (ema50 !== undefined && ema200 !== undefined) {
      prompt += ema50 > ema200
        ? '\n- Golden cross alignment (EMA50 > EMA200) — long-term bullish'
        : '\n- Death cross alignment (EMA50 < EMA200) — long-term bearish';
    }
    if (bbPctB !== undefined) {
      if (bbPctB > 0.8) prompt += '\n- Price near upper Bollinger Band (potential overbought/mean reversion)';
      else if (bbPctB < 0.2) prompt += '\n- Price near lower Bollinger Band (potential oversold/mean reversion)';
      else prompt += '\n- Price within Bollinger Bands (normal volatility)';
    }
    if (stochK !== undefined && stochD !== undefined) {
      prompt += stochK > stochD
        ? '\n- Stochastic %K above %D — bullish momentum'
        : '\n- Stochastic %K below %D — bearish momentum';
    }
    if (vwap !== undefined && ema9 !== undefined) {
      prompt += vwap > ema9
        ? '\n- VWAP above EMA9 — buyers in control intraday'
        : '\n- VWAP below EMA9 — sellers in control intraday';
    }
    if (atr14 !== undefined) prompt += `\n- ATR(14): ${atr14.toFixed(2)} (use for stop-loss placement)`;
  } else {
    prompt += '\n\nNote: No technical indicators provided. Provide a general qualitative analysis based on the symbol and timeframe.';
  }

  prompt += `\n\nProvide a complete market analysis with trend assessment, key support/resistance levels, and a specific trading recommendation with risk management guidelines.`;

  return prompt;
}

// ─── Parse LLM response into structured data ───
function parseAnalysisResponse(responseText: string): AnalysisResponse | null {
  try {
    // Extract JSON from the response (handle possible markdown wrapping)
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[0]);

    // Validate and normalize fields
    const trend = parsed.trend as string;
    if (!['bullish', 'bearish', 'neutral'].includes(trend)) {
      return null;
    }

    const confidence = typeof parsed.confidence === 'number'
      ? Math.max(0, Math.min(1, parsed.confidence))
      : 0.5;

    // Normalize keyLevels
    const keyLevels = parsed.keyLevels || {};
    const support = Array.isArray(keyLevels.support)
      ? keyLevels.support.map(String).slice(0, 4)
      : [];
    const resistance = Array.isArray(keyLevels.resistance)
      ? keyLevels.resistance.map(String).slice(0, 4)
      : [];

    if (support.length === 0 && resistance.length === 0) {
      return null;
    }

    return {
      analysis: String(parsed.analysis || '').slice(0, 1000),
      trend: trend as 'bullish' | 'bearish' | 'neutral',
      confidence: Math.round(confidence * 100) / 100,
      keyLevels: { support, resistance },
      recommendation: String(parsed.recommendation || '').slice(0, 500),
    };
  } catch {
    return null;
  }
}

// ─── Build a fallback response when LLM fails ───
function buildFallbackResponse(symbol: string, timeframe: string, indicators?: Record<string, number>): AnalysisResponse {
  const rsi = indicators?.rsi14 ?? indicators?.rsi14 ?? 50;
  const macdHist = indicators?.macdHistogram ?? 0;
  const ema9 = indicators?.ema9;
  const ema50 = indicators?.ema50;

  let trend: 'bullish' | 'bearish' | 'neutral' = 'neutral';
  if (rsi > 55 && macdHist > 0 && ema9 && ema50 && ema9 > ema50) trend = 'bullish';
  else if (rsi < 45 && macdHist < 0 && ema9 && ema50 && ema9 < ema50) trend = 'bearish';

  const price = ema9 || 0;
  const atr = indicators?.atr14 || price * 0.02;

  return {
    analysis: `Automated analysis for ${symbol} (${timeframe} timeframe). Market indicators show ${trend} conditions. RSI is at ${rsi.toFixed(1)} and MACD histogram is ${macdHist > 0 ? 'positive' : 'negative'}, suggesting ${macdHist > 0 ? 'upward' : 'downward'} momentum. ADX reads ${(indicators?.adx ?? 0).toFixed(1)}, indicating ${(indicators?.adx ?? 0) > 25 ? 'trending' : 'ranging'} market conditions. Note: This is an automated fallback analysis — AI-powered analysis will be available shortly.`,
    trend,
    confidence: 0.4,
    keyLevels: {
      support: [
        (price - atr * 1).toFixed(2),
        (price - atr * 2).toFixed(2),
        (price - atr * 3).toFixed(2),
      ],
      resistance: [
        (price + atr * 1).toFixed(2),
        (price + atr * 2).toFixed(2),
        (price + atr * 3).toFixed(2),
      ],
    },
    recommendation: `Based on ${trend} conditions on ${symbol} (${timeframe}), ${trend === 'neutral' ? 'wait for clear directional bias before entering' : trend === 'bullish' ? 'consider long positions with stops below nearest support' : 'consider short positions with stops above nearest resistance'}. Use a risk-reward ratio of at least 1:2. Position size should not risk more than 1-2% of account capital. Monitor for Break of Structure confirmation before committing.`,
  };
}

// ─── POST /api/ai-analysis ───
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body: AnalysisRequest = await request.json();

    // ── Input validation ──
    const { symbol, timeframe, indicators } = body;

    if (!symbol || typeof symbol !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid "symbol" field. Provide a trading pair like "BTCUSDT".' },
        { status: 400 },
      );
    }

    if (!timeframe || typeof timeframe !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid "timeframe" field. Provide a timeframe like "15m", "1h", "4h", "1d".' },
        { status: 400 },
      );
    }

    // ── Check cache ──
    const cacheKey = `ai-analysis-${symbol}-${timeframe}-${JSON.stringify(indicators || {})}`;
    const cached = getCached(cacheKey);
    if (cached) {
      return NextResponse.json(cached);
    }

    // ── Call OpenAI ──
    const userPrompt = buildUserPrompt(symbol, timeframe, indicators);
    let analysis: AnalysisResponse | null = null;

    try {
      const openai = getOpenAIClient();

      const completion = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });

      const responseText = completion.choices[0]?.message?.content || '';
      analysis = parseAnalysisResponse(responseText);
    } catch (llmError) {
      console.error('[ai-analysis] OpenAI call failed:', llmError);
    }

    // ── Fallback if LLM failed ──
    if (!analysis) {
      analysis = buildFallbackResponse(symbol, timeframe, indicators);
    }

    // ── Cache the result ──
    setCache(cacheKey, analysis);

    return NextResponse.json(analysis);
  } catch (error) {
    console.error('[ai-analysis] Unexpected error:', error);
    return NextResponse.json(
      {
        error: 'Failed to generate market analysis. Please try again.',
        analysis: '',
        trend: 'neutral',
        confidence: 0,
        keyLevels: { support: [], resistance: [] },
        recommendation: 'Analysis unavailable. Exercise caution and wait for proper analysis before trading.',
      },
      { status: 500 },
    );
  }
}
