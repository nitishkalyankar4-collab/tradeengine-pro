// ─── Multi-Strategy Trading Engine ───
import type { Candle as OHLCV } from './store';
import type { Indicators, MarketRegime } from './indicators';
import { detectMarketRegime } from './indicators';

export type StrategyName = 'trend_following' | 'mean_reversion' | 'breakout' | 'smc';
export type SignalDirection = 'LONG' | 'SHORT' | 'NEUTRAL';
export type SignalQuality = 'A+' | 'A' | 'B' | 'C';

export interface StrategySignal {
  id: string;
  strategy: StrategyName;
  symbol: string;
  direction: SignalDirection;
  quality: SignalQuality;
  entryPrice: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  riskReward: number;
  confidence: number;
  regime: MarketRegime;
  timeframe: string;
  indicators: Record<string, number>;
  reasoning: string[];
  timestamp: number;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 10) + Date.now().toString(36);
}

// ─── Strategy 1: Institutional Trend Following ───
export function runTrendFollowing(data: OHLCV[], indicators: Indicators, symbol: string, timeframe: string): StrategySignal | null {
  const { ema9, ema21, ema200, adx, rsi14, macdHistogram, bollingerUpper, bollingerLower, volumeRate } = indicators;
  const price = data[data.length - 1].close;
  const reasons: string[] = [];
  let score = 0;

  // LONG conditions
  const longConditions = [
    { check: price > ema200, msg: 'Price above EMA200 (primary trend)', weight: 20 },
    { check: ema9 > ema21, msg: 'EMA9 > EMA21 (trigger)', weight: 25 },
    { check: adx > 25, msg: `ADX ${adx.toFixed(1)} > 25 (strong trend)`, weight: 20 },
    { check: rsi14 > 40 && rsi14 < 70, msg: `RSI ${rsi14.toFixed(1)} in momentum zone`, weight: 15 },
    { check: volumeRate > 1.5, msg: `Volume ${volumeRate.toFixed(1)}x average`, weight: 10 },
    { check: macdHistogram > 0, msg: 'MACD histogram positive', weight: 10 },
  ];

  // SHORT conditions
  const shortConditions = [
    { check: price < ema200, msg: 'Price below EMA200 (primary trend)', weight: 20 },
    { check: ema9 < ema21, msg: 'EMA9 < EMA21 (trigger)', weight: 25 },
    { check: adx > 25, msg: `ADX ${adx.toFixed(1)} > 25 (strong trend)`, weight: 20 },
    { check: rsi14 > 30 && rsi14 < 60, msg: `RSI ${rsi14.toFixed(1)} in momentum zone`, weight: 15 },
    { check: volumeRate > 1.5, msg: `Volume ${volumeRate.toFixed(1)}x average`, weight: 10 },
    { check: macdHistogram < 0, msg: 'MACD histogram negative', weight: 10 },
  ];

  const isLong = longConditions.filter(c => { if (c.check) { reasons.push(c.msg); score += c.weight; } return c.check; }).length >= 4;
  const isShort = !isLong && shortConditions.filter(c => { if (c.check) { reasons.push(c.msg); score += c.weight; } return c.check; }).length >= 4;

  if (!isLong && !isShort) return null;

  const direction: SignalDirection = isLong ? 'LONG' : 'SHORT';
  const atr = indicators.atr14;
  const stopLoss = isLong ? price - 2.5 * atr : price + 2.5 * atr;
  const risk = Math.abs(price - stopLoss);
  const quality: SignalQuality = score >= 90 ? 'A+' : score >= 75 ? 'A' : score >= 60 ? 'B' : 'C';

  return {
    id: generateId(),
    strategy: 'trend_following',
    symbol,
    direction,
    quality,
    entryPrice: price,
    stopLoss,
    takeProfit1: isLong ? price + risk * 2 : price - risk * 2,
    takeProfit2: isLong ? price + risk * 3 : price - risk * 3,
    takeProfit3: isLong ? price + risk * 5 : price - risk * 5,
    riskReward: 3,
    confidence: Math.min(score / 100, 1),
    regime: detectMarketRegime(indicators),
    timeframe,
    indicators: { adx, rsi14, ema9, ema21, ema200, macdHistogram },
    reasoning: reasons,
    timestamp: Date.now(),
  };
}

// ─── Strategy 2: Mean Reversion Scalping ───
export function runMeanReversion(data: OHLCV[], indicators: Indicators, symbol: string, timeframe: string): StrategySignal | null {
  const { rsi14, stochasticK, stochasticD, bollingerUpper, bollingerMiddle, bollingerLower, bollingerPctB, volumeRate, vwap } = indicators;
  const price = data[data.length - 1].close;
  const reasons: string[] = [];
  let score = 0;

  const isLong = rsi14 < 30 && stochasticK < 20 && stochasticK > stochasticD &&
    bollingerPctB < 0.1 && volumeRate > 1.5 && Math.abs(price - vwap) / vwap < 0.005;

  const isShort = rsi14 > 70 && stochasticK > 80 && stochasticK < stochasticD &&
    bollingerPctB > 0.9 && volumeRate > 1.5 && Math.abs(price - vwap) / vwap < 0.005;

  if (isLong) {
    reasons.push(`RSI ${rsi14.toFixed(1)} < 30 (oversold)`);
    reasons.push(`Stoch %K ${stochasticK.toFixed(1)} < 20`);
    reasons.push(`BB %B ${bollingerPctB.toFixed(2)} near lower band`);
    reasons.push(`Volume ${volumeRate.toFixed(1)}x average (spike)`);
    score = 85;
  } else if (isShort) {
    reasons.push(`RSI ${rsi14.toFixed(1)} > 70 (overbought)`);
    reasons.push(`Stoch %K ${stochasticK.toFixed(1)} > 80`);
    reasons.push(`BB %B ${bollingerPctB.toFixed(2)} near upper band`);
    reasons.push(`Volume ${volumeRate.toFixed(1)}x average (spike)`);
    score = 85;
  } else {
    return null;
  }

  const direction: SignalDirection = isLong ? 'LONG' : 'SHORT';
  const atr = indicators.atr14;
  const stopLoss = isLong ? price - 1.5 * atr : price + 1.5 * atr;
  const risk = Math.abs(price - stopLoss);

  return {
    id: generateId(),
    strategy: 'mean_reversion',
    symbol,
    direction,
    quality: score >= 90 ? 'A+' : score >= 75 ? 'A' : 'B',
    entryPrice: price,
    stopLoss,
    takeProfit1: isLong ? bollingerMiddle : bollingerMiddle,
    takeProfit2: isLong ? vwap : vwap,
    takeProfit3: isLong ? price + risk * 2 : price - risk * 2,
    riskReward: 1.5,
    confidence: score / 100,
    regime: detectMarketRegime(indicators),
    timeframe,
    indicators: { rsi14, stochasticK, bollingerPctB, volumeRate },
    reasoning: reasons,
    timestamp: Date.now(),
  };
}

// ─── Strategy 3: Breakout Trading ───
export function runBreakout(data: OHLCV[], indicators: Indicators, symbol: string, timeframe: string): StrategySignal | null {
  const { rsi14, adx, atr14, atrPercentile, volumeRate, donchianUpper, donchianLower, keltnerUpper, keltnerLower } = indicators;
  const price = data[data.length - 1].close;
  const reasons: string[] = [];
  let score = 0;

  // Check for consolidation (low ATR percentile)
  if (atrPercentile > 50) return null;

  const isLongBreakout = price > donchianUpper && volumeRate > 2.5 && rsi14 > 50;
  const isShortBreakout = price < donchianLower && volumeRate > 2.5 && rsi14 < 50;

  if (isLongBreakout) {
    reasons.push(`Price ${price.toFixed(2)} > Donchian upper ${donchianUpper.toFixed(2)}`);
    reasons.push(`Volume ${volumeRate.toFixed(1)}x average (breakout volume)`);
    reasons.push(`RSI ${rsi14.toFixed(1)} > 50 (momentum confirmed)`);
    reasons.push(`ATR percentile ${atrPercentile.toFixed(0)}% (consolidation phase)`);
    score = 88;
  } else if (isShortBreakout) {
    reasons.push(`Price ${price.toFixed(2)} < Donchian lower ${donchianLower.toFixed(2)}`);
    reasons.push(`Volume ${volumeRate.toFixed(1)}x average (breakout volume)`);
    reasons.push(`RSI ${rsi14.toFixed(1)} < 50 (momentum confirmed)`);
    reasons.push(`ATR percentile ${atrPercentile.toFixed(0)}% (consolidation phase)`);
    score = 88;
  } else {
    return null;
  }

  const direction: SignalDirection = isLongBreakout ? 'LONG' : 'SHORT';
  const consolidationRange = donchianUpper - donchianLower;
  const stopLoss = isLongBreakout ? donchianLower : donchianUpper;
  const risk = Math.abs(price - stopLoss);

  return {
    id: generateId(),
    strategy: 'breakout',
    symbol,
    direction,
    quality: score >= 90 ? 'A+' : score >= 75 ? 'A' : 'B',
    entryPrice: price,
    stopLoss,
    takeProfit1: isLongBreakout ? price + consolidationRange : price - consolidationRange,
    takeProfit2: isLongBreakout ? price + consolidationRange * 2 : price - consolidationRange * 2,
    takeProfit3: isLongBreakout ? price + consolidationRange * 3 : price - consolidationRange * 3,
    riskReward: risk > 0 ? Math.min((consolidationRange * 2) / risk, 10) : 2,
    confidence: score / 100,
    regime: detectMarketRegime(indicators),
    timeframe,
    indicators: { rsi14, atrPercentile, volumeRate },
    reasoning: reasons,
    timestamp: Date.now(),
  };
}

// ─── Strategy 4: Smart Money Concepts (SMC) ───
export function runSMC(data: OHLCV[], indicators: Indicators, symbol: string, timeframe: string): StrategySignal | null {
  const price = data[data.length - 1].close;
  const reasons: string[] = [];
  let score = 0;
  const len = data.length;

  // Detect Order Blocks
  let bullishOB = 0, bearishOB = 0;
  for (let i = Math.max(0, len - 10); i < len - 3; i++) {
    const candle = data[i];
    const next = data[i + 1];
    if (next.close > candle.high + candle.close * 0.001) bullishOB = candle.close; // Impulsive bullish move
    if (next.close < candle.low - candle.close * 0.001) bearishOB = candle.close; // Impulsive bearish move
  }

  // Detect Fair Value Gaps
  let bullishFVG = 0, bearishFVG = 0;
  for (let i = Math.max(0, len - 5); i < len; i++) {
    if (data[i - 2] && data[i].low > data[i - 2].high) bullishFVG = (data[i].low + data[i - 2].high) / 2;
    if (data[i - 2] && data[i].high < data[i - 2].low) bearishFVG = (data[i].high + data[i - 2].low) / 2;
  }

  // Detect Liquidity Sweep
  const recentHighs = data.slice(-20).map(d => d.high);
  const recentLows = data.slice(-20).map(d => d.low);
  const swingHigh = Math.max(...recentHighs);
  const swingLow = Math.min(...recentLows);
  const sweptHigh = price > swingHigh * 1.001;
  const sweptLow = price < swingLow * 0.999;

  // Detect Break of Structure
  let bos = 'none';
  const ema21 = indicators.ema21;
  if (price > ema21 && data[len - 2].close < ema21) bos = 'bullish';
  if (price < ema21 && data[len - 2].close > ema21) bos = 'bearish';

  // OTE Zone (0.618-0.786 Fibonacci)
  const recentRange = swingHigh - swingLow;
  const fib618 = swingLow + recentRange * 0.618;
  const fib786 = swingLow + recentRange * 0.786;
  const inOTE = price >= fib618 && price <= fib786;

  // LONG SMC: Price in OTE + bullish OB nearby + liquidity swept + BoS bullish
  const isLongSMC = inOTE && bullishOB > 0 && sweptLow && bos === 'bullish';
  const isShortSMC = inOTE && bearishOB > 0 && sweptHigh && bos === 'bearish';

  if (isLongSMC) {
    reasons.push(`Price in OTE zone (${fib618.toFixed(0)}-${fib786.toFixed(0)})`);
    reasons.push(`Bullish Order Block at ${bullishOB.toFixed(2)}`);
    reasons.push(`Liquidity swept below swing low ${swingLow.toFixed(2)}`);
    reasons.push('Break of Structure (bullish)');
    if (bullishFVG > 0) reasons.push(`Fair Value Gap at ${bullishFVG.toFixed(2)}`);
    score = bullishFVG > 0 ? 100 : 90;
  } else if (isShortSMC) {
    reasons.push(`Price in OTE zone (${fib618.toFixed(0)}-${fib786.toFixed(0)})`);
    reasons.push(`Bearish Order Block at ${bearishOB.toFixed(2)}`);
    reasons.push(`Liquidity swept above swing high ${swingHigh.toFixed(2)}`);
    reasons.push('Break of Structure (bearish)');
    if (bearishFVG > 0) reasons.push(`Fair Value Gap at ${bearishFVG.toFixed(2)}`);
    score = bearishFVG > 0 ? 100 : 90;
  } else {
    return null;
  }

  const direction: SignalDirection = isLongSMC ? 'LONG' : 'SHORT';
  const atr = indicators.atr14;
  const stopLoss = isLongSMC ? Math.min(swingLow, bullishOB) - atr : Math.max(swingHigh, bearishOB) + atr;
  const risk = Math.abs(price - stopLoss);

  return {
    id: generateId(),
    strategy: 'smc',
    symbol,
    direction,
    quality: score >= 90 ? 'A+' : score >= 75 ? 'A' : 'B',
    entryPrice: price,
    stopLoss,
    takeProfit1: isLongSMC ? swingHigh + atr : swingLow - atr,
    takeProfit2: isLongSMC ? price + risk * 3 : price - risk * 3,
    takeProfit3: isLongSMC ? price + risk * 5 : price - risk * 5,
    riskReward: 3,
    confidence: score / 100,
    regime: detectMarketRegime(indicators),
    timeframe,
    indicators: { ema21, rsi14: indicators.rsi14, atr14: atr },
    reasoning: reasons,
    timestamp: Date.now(),
  };
}

// ─── Run All Strategies ───
export function runAllStrategies(
  data: OHLCV[],
  indicators: Indicators,
  symbol: string,
  timeframe: string
): StrategySignal[] {
  const signals: StrategySignal[] = [];

  const trend = runTrendFollowing(data, indicators, symbol, timeframe);
  if (trend) signals.push(trend);

  const mr = runMeanReversion(data, indicators, symbol, timeframe);
  if (mr) signals.push(mr);

  const bo = runBreakout(data, indicators, symbol, timeframe);
  if (bo) signals.push(bo);

  const smc = runSMC(data, indicators, symbol, timeframe);
  if (smc) signals.push(smc);

  return signals;
}

// ─── Position Sizing ───
export function calculatePositionSize(
  accountBalance: number,
  riskPerTrade: number,
  entryPrice: number,
  stopLoss: number,
  maxPositionPercent: number = 10,
  currentVolatility: number = 1,
  avgVolatility: number = 1
): { positionSize: number; riskAmount: number; positionValue: number; adjustedSize: number } {
  const riskAmount = accountBalance * (riskPerTrade / 100);
  const riskPerUnit = Math.abs(entryPrice - stopLoss);
  if (riskPerUnit === 0) return { positionSize: 0, riskAmount, positionValue: 0, adjustedSize: 0 };

  const positionSize = riskAmount / riskPerUnit;
  const volatilityScalar = avgVolatility / Math.max(currentVolatility, 0.01);
  const adjustedSize = positionSize * Math.min(volatilityScalar, 2);
  const maxPositionValue = accountBalance * (maxPositionPercent / 100);
  const finalSize = Math.min(adjustedSize, maxPositionValue / entryPrice);

  return {
    positionSize: Math.floor(positionSize * 100) / 100,
    riskAmount,
    positionValue: Math.floor(positionSize * entryPrice * 100) / 100,
    adjustedSize: Math.floor(finalSize * 100) / 100,
  };
}
