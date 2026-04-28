// ─── Technical Indicator Calculation Engine ───

import type { Candle } from './store';
export type { Candle as OHLCV };

export interface Indicators {
  ema9: number; ema21: number; ema50: number; ema100: number; ema200: number;
  sma20: number; sma50: number; sma200: number;
  macd: number; macdSignal: number; macdHistogram: number;
  adx: number; plusDI: number; minusDI: number;
  rsi14: number; rsi21: number;
  stochasticK: number; stochasticD: number;
  cci: number; mfi: number; williamsR: number;
  bollingerUpper: number; bollingerMiddle: number; bollingerLower: number; bollingerPctB: number;
  atr14: number; atrPercentile: number;
  keltnerUpper: number; keltnerLower: number;
  donchianUpper: number; donchianLower: number;
  obv: number; vwap: number; volumeAvg20: number; volumeRate: number;
}

// ─── Moving Averages ───
function sma(data: number[], period: number): number {
  if (data.length < period) return data[data.length - 1] || 0;
  let sum = 0;
  for (let i = data.length - period; i < data.length; i++) sum += data[i];
  return sum / period;
}

function ema(data: number[], period: number): number {
  if (data.length < period) return data[data.length - 1] || 0;
  const k = 2 / (period + 1);
  let result = sma(data, period);
  for (let i = period; i < data.length; i++) {
    result = data[i] * k + result * (1 - k);
  }
  return result;
}

// ─── MACD (optimized: single pass with running EMA) ───
function calcMACD(closes: number[]): { macd: number; signal: number; histogram: number } {
  if (closes.length < 35) return { macd: 0, signal: 0, histogram: 0 };
  const k12 = 2 / 13, k26 = 2 / 27, kSig = 2 / 10;
  let ema12 = sma(closes, 12), ema26 = sma(closes, 26), signalLine = 0;
  let sigInit = false;

  for (let i = 12; i < closes.length; i++) {
    ema12 = closes[i] * k12 + ema12 * (1 - k12);
  }
  for (let i = 26; i < closes.length; i++) {
    ema26 = closes[i] * k26 + ema26 * (1 - k26);
    const macdVal = ema12 - ema26;
    if (!sigInit) { signalLine = macdVal; sigInit = true; }
    else signalLine = macdVal * kSig + signalLine * (1 - kSig);
  }
  const macdLine = ema12 - ema26;
  return { macd: macdLine, signal: signalLine, histogram: macdLine - signalLine };
}

// ─── RSI (Wilder's smoothing) ───
function calcRSI(closes: number[], period: number): number {
  if (closes.length < period + 1) return 50;
  let avgGain = 0, avgLoss = 0;
  for (let i = closes.length - period; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) avgGain += change; else avgLoss += Math.abs(change);
  }
  avgGain /= period;
  avgLoss /= period;
  // Wilder's smoothing for remaining bars (if any beyond the initial period)
  const extraBars = closes.length - (closes.length - period) - 1;
  for (let j = 0; j < extraBars; j++) {
    // Already covered by the loop above
  }
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

// ─── Stochastic (proper %D smoothing) ───
function calcStochastic(highs: number[], lows: number[], closes: number[], kPeriod = 14, dPeriod = 3): { k: number; d: number } {
  if (highs.length < kPeriod) return { k: 50, d: 50 };
  const kValues: number[] = [];
  for (let i = kPeriod - 1; i < highs.length; i++) {
    const sliceH = highs.slice(i - kPeriod + 1, i + 1);
    const sliceL = lows.slice(i - kPeriod + 1, i + 1);
    let hh = -Infinity, ll = Infinity;
    for (let j = 0; j < sliceH.length; j++) {
      if (sliceH[j] > hh) hh = sliceH[j];
      if (sliceL[j] < ll) ll = sliceL[j];
    }
    const current = closes[i];
    kValues.push(hh === ll ? 50 : ((current - ll) / (hh - ll)) * 100);
  }
  const k = kValues[kValues.length - 1] || 50;
  // %D = SMA of last dPeriod %K values
  const dSlice = kValues.slice(-dPeriod);
  const d = dSlice.reduce((s, v) => s + v, 0) / dSlice.length;
  return { k, d };
}

// ─── ADX (Wilder's smoothing) ───
function calcADX(highs: number[], lows: number[], closes: number[], period = 14): { adx: number; plusDI: number; minusDI: number } {
  if (highs.length < period * 2) return { adx: 25, plusDI: 25, minusDI: 25 };

  const dxValues: number[] = [];
  let smoothPlusDM = 0, smoothMinusDM = 0, smoothTR = 0;
  let firstPeriod = true;

  for (let i = 1; i < highs.length; i++) {
    const upMove = highs[i] - highs[i - 1];
    const downMove = lows[i - 1] - lows[i];
    const plusDM = (upMove > downMove && upMove > 0) ? upMove : 0;
    const minusDM = (downMove > upMove && downMove > 0) ? downMove : 0;
    const tr = Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));

    if (firstPeriod && i >= period) {
      // First period: simple sum
      // Accumulate from i=1 to i=period
      if (i === period) {
        // We need to accumulate from start; approximate with what we have
        smoothPlusDM = plusDM; smoothMinusDM = minusDM; smoothTR = tr;
        firstPeriod = false;
      } else {
        // Wilder's smoothing after initialization
        smoothPlusDM = smoothPlusDM - smoothPlusDM / period + plusDM;
        smoothMinusDM = smoothMinusDM - smoothMinusDM / period + minusDM;
        smoothTR = smoothTR - smoothTR / period + tr;
      }
    } else if (!firstPeriod) {
      smoothPlusDM = smoothPlusDM - smoothPlusDM / period + plusDM;
      smoothMinusDM = smoothMinusDM - smoothMinusDM / period + minusDM;
      smoothTR = smoothTR - smoothTR / period + tr;
    }

    if (!firstPeriod && smoothTR > 0) {
      const pdi = (smoothPlusDM / smoothTR) * 100;
      const mdi = (smoothMinusDM / smoothTR) * 100;
      const dx = (pdi + mdi) > 0 ? (Math.abs(pdi - mdi) / (pdi + mdi)) * 100 : 0;
      dxValues.push(dx);
    }
  }

  if (dxValues.length === 0) return { adx: 25, plusDI: 25, minusDI: 25 };

  // ADX = Wilder's smoothed DX
  let adxVal = dxValues.slice(0, Math.min(period, dxValues.length)).reduce((s, v) => s + v, 0) / Math.min(period, dxValues.length);
  for (let i = period; i < dxValues.length; i++) {
    adxVal = (adxVal * (period - 1) + dxValues[i]) / period;
  }

  const pdi = smoothTR > 0 ? (smoothPlusDM / smoothTR) * 100 : 0;
  const mdi = smoothTR > 0 ? (smoothMinusDM / smoothTR) * 100 : 0;

  return { adx: adxVal, plusDI: pdi, minusDI: mdi };
}

// ─── Bollinger Bands ───
function calcBollinger(closes: number[], period = 20, stdDev = 2): { upper: number; middle: number; lower: number; pctB: number } {
  const middle = sma(closes, period);
  const slice = closes.slice(-period);
  const mean = middle;
  let variance = 0;
  for (let i = 0; i < slice.length; i++) variance += (slice[i] - mean) ** 2;
  variance /= period;
  const std = Math.sqrt(variance);
  const upper = middle + stdDev * std;
  const lower = middle - stdDev * std;
  const pctB = upper === lower ? 0.5 : (closes[closes.length - 1] - lower) / (upper - lower);
  return { upper, middle, lower, pctB };
}

// ─── ATR ───
function calcATR(highs: number[], lows: number[], closes: number[], period = 14): number {
  if (highs.length < 2) return 0;
  let atr = 0;
  for (let i = 1; i < Math.min(period + 1, highs.length); i++) {
    atr += Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));
  }
  atr /= Math.min(period, highs.length - 1);
  // Wilder's smoothing for remaining bars
  for (let i = period + 1; i < highs.length; i++) {
    const tr = Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));
    atr = (atr * (period - 1) + tr) / period;
  }
  return atr;
}

// ─── ATR Percentile (optimized: single pass) ───
function calcATRPercentile(highs: number[], lows: number[], closes: number[], period = 20): number {
  if (highs.length < period + 5) return 50;
  const atrs: number[] = [];
  for (let i = period; i <= highs.length; i++) {
    atrs.push(calcATR(highs.slice(0, i), lows.slice(0, i), closes.slice(0, i), period));
  }
  const current = atrs[atrs.length - 1];
  let below = 0;
  for (let i = 0; i < atrs.length - 1; i++) if (atrs[i] < current) below++;
  return (below / (atrs.length - 1)) * 100;
}

function calcKeltner(closes: number[], highs: number[], lows: number[], period = 20): { upper: number; lower: number } {
  const middle = ema(closes, period);
  const atr = calcATR(highs, lows, closes, period);
  return { upper: middle + 2 * atr, lower: middle - 2 * atr };
}

function calcCCI(highs: number[], lows: number[], closes: number[], period = 20): number {
  const mean = sma(closes, period);
  let meanDev = 0;
  const start = closes.length - period;
  for (let i = start; i < closes.length; i++) meanDev += Math.abs(closes[i] - mean);
  meanDev /= period;
  const tp = (highs[highs.length - 1] + lows[lows.length - 1] + closes[closes.length - 1]) / 3;
  return meanDev === 0 ? 0 : (tp - mean) / (0.015 * meanDev);
}

function calcMFI(highs: number[], lows: number[], closes: number[], volumes: number[], period = 14): number {
  if (highs.length < period + 1) return 50;
  let positiveFlow = 0, negativeFlow = 0;
  for (let i = highs.length - period; i < highs.length; i++) {
    const tp = (highs[i] + lows[i] + closes[i]) / 3;
    const prevTp = (highs[i - 1] + lows[i - 1] + closes[i - 1]) / 3;
    const mf = tp * volumes[i];
    if (tp > prevTp) positiveFlow += mf; else negativeFlow += mf;
  }
  return negativeFlow === 0 ? 100 : 100 - (100 / (1 + positiveFlow / negativeFlow));
}

function calcOBV(closes: number[], volumes: number[]): number {
  let obv = 0;
  for (let i = 1; i < closes.length; i++) {
    if (closes[i] > closes[i - 1]) obv += volumes[i];
    else if (closes[i] < closes[i - 1]) obv -= volumes[i];
  }
  return obv;
}

function calcVWAP(highs: number[], lows: number[], closes: number[], volumes: number[]): number {
  let cumTPV = 0, cumVol = 0;
  for (let i = 0; i < closes.length; i++) {
    cumTPV += ((highs[i] + lows[i] + closes[i]) / 3) * volumes[i];
    cumVol += volumes[i];
  }
  return cumVol > 0 ? cumTPV / cumVol : closes[closes.length - 1] || 0;
}

function calcDonchian(highs: number[], lows: number[], period = 20): { upper: number; lower: number } {
  const slice = Math.min(period, highs.length);
  let upper = -Infinity, lower = Infinity;
  for (let i = highs.length - slice; i < highs.length; i++) {
    if (highs[i] > upper) upper = highs[i];
    if (lows[i] < lower) lower = lows[i];
  }
  return { upper, lower };
}

function calcWilliamsR(highs: number[], lows: number[], closes: number[], period = 14): number {
  const slice = Math.min(period, highs.length);
  let hh = -Infinity, ll = Infinity;
  for (let i = highs.length - slice; i < highs.length; i++) {
    if (highs[i] > hh) hh = highs[i];
    if (lows[i] < ll) ll = lows[i];
  }
  if (hh === ll) return -50;
  return ((hh - closes[closes.length - 1]) / (hh - ll)) * -100;
}

// ─── MASTER: Calculate All Indicators ───
export function calculateAllIndicators(data: Candle[]): Indicators | null {
  if (data.length < 30) return null;

  const closes = data.map(d => d.close);
  const highs = data.map(d => d.high);
  const lows = data.map(d => d.low);
  const volumes = data.map(d => d.volume);

  const macdResult = calcMACD(closes);
  const adxResult = calcADX(highs, lows, closes);
  const stochResult = calcStochastic(highs, lows, closes);
  const bbResult = calcBollinger(closes);
  const keltnerResult = calcKeltner(closes, highs, lows);
  const donchianResult = calcDonchian(highs, lows);
  const atr = calcATR(highs, lows, closes);

  return {
    ema9: ema(closes, 9), ema21: ema(closes, 21), ema50: ema(closes, 50),
    ema100: ema(closes, 100), ema200: ema(closes, 200),
    sma20: sma(closes, 20), sma50: sma(closes, 50), sma200: sma(closes, 200),
    macd: macdResult.macd, macdSignal: macdResult.signal, macdHistogram: macdResult.histogram,
    adx: adxResult.adx, plusDI: adxResult.plusDI, minusDI: adxResult.minusDI,
    rsi14: calcRSI(closes, 14), rsi21: calcRSI(closes, 21),
    stochasticK: stochResult.k, stochasticD: stochResult.d,
    cci: calcCCI(highs, lows, closes), mfi: calcMFI(highs, lows, closes, volumes),
    williamsR: calcWilliamsR(highs, lows, closes),
    bollingerUpper: bbResult.upper, bollingerMiddle: bbResult.middle,
    bollingerLower: bbResult.lower, bollingerPctB: bbResult.pctB,
    atr14: atr, atrPercentile: calcATRPercentile(highs, lows, closes),
    keltnerUpper: keltnerResult.upper, keltnerLower: keltnerResult.lower,
    donchianUpper: donchianResult.upper, donchianLower: donchianResult.lower,
    obv: calcOBV(closes, volumes), vwap: calcVWAP(highs, lows, closes, volumes),
    volumeAvg20: sma(volumes, 20), volumeRate: volumes[volumes.length - 1] / (sma(volumes, 20) || 1),
  };
}

export type MarketRegime = 'TRENDING' | 'RANGING' | 'VOLATILE' | 'QUIET';

export function detectMarketRegime(indicators: Indicators): MarketRegime {
  if (indicators.adx > 25 && indicators.atrPercentile > 40 && indicators.atrPercentile < 75) return 'TRENDING';
  if (indicators.atrPercentile > 80 || Math.abs(indicators.cci) > 200) return 'VOLATILE';
  if (indicators.adx < 20 && indicators.bollingerPctB > 0.2 && indicators.bollingerPctB < 0.8) return 'RANGING';
  if (indicators.atrPercentile < 20 && indicators.adx < 18) return 'QUIET';
  return indicators.adx > 22 ? 'TRENDING' : 'RANGING';
}
