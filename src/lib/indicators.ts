// ─── Technical Indicator Calculation Engine ───
// Pure TypeScript, no external dependencies

export interface OHLCV {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface Indicators {
  // Trend
  ema9: number; ema21: number; ema50: number; ema100: number; ema200: number;
  sma20: number; sma50: number; sma200: number;
  macd: number; macdSignal: number; macdHistogram: number;
  adx: number; plusDI: number; minusDI: number;
  // Momentum
  rsi14: number; rsi21: number;
  stochasticK: number; stochasticD: number;
  cci: number; mfi: number; williamsR: number;
  // Volatility
  bollingerUpper: number; bollingerMiddle: number; bollingerLower: number; bollingerPctB: number;
  atr14: number; atrPercentile: number;
  keltnerUpper: number; keltnerLower: number;
  donchianUpper: number; donchianLower: number;
  // Volume
  obv: number; vwap: number; volumeAvg20: number;
  volumeRate: number;
}

// ─── Moving Averages ───
function sma(data: number[], period: number): number {
  if (data.length < period) return data[data.length - 1] || 0;
  const slice = data.slice(-period);
  return slice.reduce((s, v) => s + v, 0) / period;
}

function ema(data: number[], period: number): number {
  if (data.length < period) return data[data.length - 1] || 0;
  const k = 2 / (period + 1);
  let result = sma(data.slice(0, period), period);
  for (let i = period; i < data.length; i++) {
    result = data[i] * k + result * (1 - k);
  }
  return result;
}

// ─── MACD ───
function calcMACD(closes: number[]): { macd: number; signal: number; histogram: number } {
  const ema12 = ema(closes, 12);
  const ema26 = ema(closes, 26);
  const macdLine = ema12 - ema26;
  // Approximate signal as smoothed MACD
  const macdHistory: number[] = [];
  for (let i = 26; i <= closes.length; i++) {
    const e12 = ema(closes.slice(0, i), 12);
    const e26 = ema(closes.slice(0, i), 26);
    macdHistory.push(e12 - e26);
  }
  const signal = ema(macdHistory, 9);
  return { macd: macdLine, signal, histogram: macdLine - signal };
}

// ─── RSI ───
function calcRSI(closes: number[], period: number): number {
  if (closes.length < period + 1) return 50;
  const changes = closes.slice(-(period + 1)).map((c, i) => {
    if (i === 0) return 0;
    return closes.slice(-(period + 1))[i] - closes.slice(-(period + 1))[i - 1];
  }).slice(1);

  let avgGain = 0, avgLoss = 0;
  for (let i = 0; i < period; i++) {
    if (changes[i] > 0) avgGain += changes[i];
    else avgLoss += Math.abs(changes[i]);
  }
  avgGain /= period;
  avgLoss /= period;
  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - (100 / (1 + rs));
}

// ─── Stochastic ───
function calcStochastic(highs: number[], lows: number[], closes: number[], kPeriod = 14, dPeriod = 3): { k: number; d: number } {
  const len = Math.min(kPeriod, highs.length);
  const sliceH = highs.slice(-len);
  const sliceL = lows.slice(-len);
  const hh = Math.max(...sliceH);
  const ll = Math.min(...sliceL);
  const current = closes[closes.length - 1];
  const k = hh === ll ? 50 : ((current - ll) / (hh - ll)) * 100;
  // Simplified %D as SMA of recent %K values
  const d = k; // Would need history of K values for proper D
  return { k, d };
}

// ─── ADX ───
function calcADX(highs: number[], lows: number[], closes: number[], period = 14): { adx: number; plusDI: number; minusDI: number } {
  if (highs.length < period + 1) return { adx: 25, plusDI: 25, minusDI: 25 };
  
  let plusDMs = 0, minusDMs = 0, trs = 0;
  for (let i = Math.max(0, highs.length - period); i < highs.length; i++) {
    const upMove = highs[i] - highs[i - 1];
    const downMove = lows[i - 1] - lows[i];
    plusDMs += (upMove > downMove && upMove > 0) ? upMove : 0;
    minusDMs += (downMove > upMove && downMove > 0) ? downMove : 0;
    trs += Math.max(highs[i] - lows[i], Math.abs(highs[i] - closes[i - 1]), Math.abs(lows[i] - closes[i - 1]));
  }
  
  const plusDI = trs > 0 ? (plusDMs / trs) * 100 : 0;
  const minusDI = trs > 0 ? (minusDMs / trs) * 100 : 0;
  const dx = (plusDI + minusDI) > 0 ? (Math.abs(plusDI - minusDI) / (plusDI + minusDI)) * 100 : 0;
  
  return { adx: dx, plusDI, minusDI };
}

// ─── Bollinger Bands ───
function calcBollinger(closes: number[], period = 20, stdDev = 2): { upper: number; middle: number; lower: number; pctB: number } {
  const middle = sma(closes, period);
  const slice = closes.slice(-period);
  const mean = middle;
  const variance = slice.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / period;
  const std = Math.sqrt(variance);
  const upper = middle + stdDev * std;
  const lower = middle - stdDev * std;
  const pctB = upper === lower ? 0.5 : (closes[closes.length - 1] - lower) / (upper - lower);
  return { upper, middle, lower, pctB };
}

// ─── ATR ───
function calcATR(highs: number[], lows: number[], closes: number[], period = 14): number {
  if (highs.length < 2) return 0;
  const trs: number[] = [];
  for (let i = 1; i < highs.length; i++) {
    trs.push(Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1])
    ));
  }
  return sma(trs, Math.min(period, trs.length));
}

// ─── Keltner Channels ───
function calcKeltner(closes: number[], highs: number[], lows: number[], period = 20): { upper: number; lower: number } {
  const middle = ema(closes, period);
  const atr = calcATR(highs, lows, closes, period);
  return { upper: middle + 2 * atr, lower: middle - 2 * atr };
}

// ─── CCI ───
function calcCCI(highs: number[], lows: number[], closes: number[], period = 20): number {
  const tps = closes.map((c, i) => (highs[i] + lows[i] + c) / 3);
  const mean = sma(tps, period);
  const slice = tps.slice(-period);
  const meanDev = slice.reduce((s, v) => s + Math.abs(v - mean), 0) / period;
  return meanDev === 0 ? 0 : (tps[tps.length - 1] - mean) / (0.015 * meanDev);
}

// ─── MFI ───
function calcMFI(highs: number[], lows: number[], closes: number[], volumes: number[], period = 14): number {
  if (highs.length < period + 1) return 50;
  let positiveFlow = 0, negativeFlow = 0;
  for (let i = highs.length - period; i < highs.length; i++) {
    const tp = (highs[i] + lows[i] + closes[i]) / 3;
    const prevTp = (highs[i - 1] + lows[i - 1] + closes[i - 1]) / 3;
    const mf = tp * volumes[i];
    if (tp > prevTp) positiveFlow += mf;
    else negativeFlow += mf;
  }
  return negativeFlow === 0 ? 100 : 100 - (100 / (1 + positiveFlow / negativeFlow));
}

// ─── OBV ───
function calcOBV(closes: number[], volumes: number[]): number {
  let obv = 0;
  for (let i = 1; i < closes.length; i++) {
    if (closes[i] > closes[i - 1]) obv += volumes[i];
    else if (closes[i] < closes[i - 1]) obv -= volumes[i];
  }
  return obv;
}

// ─── VWAP ───
function calcVWAP(highs: number[], lows: number[], closes: number[], volumes: number[]): number {
  let cumTPV = 0, cumVol = 0;
  for (let i = 0; i < closes.length; i++) {
    const tp = (highs[i] + lows[i] + closes[i]) / 3;
    cumTPV += tp * volumes[i];
    cumVol += volumes[i];
  }
  return cumVol > 0 ? cumTPV / cumVol : closes[closes.length - 1] || 0;
}

// ─── ATR Percentile ───
function calcATRPercentile(highs: number[], lows: number[], closes: number[], period = 20): number {
  const atrs: number[] = [];
  for (let i = 20; i <= highs.length; i++) {
    atrs.push(calcATR(highs.slice(0, i), lows.slice(0, i), closes.slice(0, i), period));
  }
  if (atrs.length < 5) return 50;
  const current = atrs[atrs.length - 1];
  const below = atrs.filter(a => a < current).length;
  return (below / atrs.length) * 100;
}

// ─── Donchian Channels ───
function calcDonchian(highs: number[], lows: number[], period = 20): { upper: number; lower: number } {
  return {
    upper: Math.max(...highs.slice(-period)),
    lower: Math.min(...lows.slice(-period)),
  };
}

// ─── Williams %R ───
function calcWilliamsR(highs: number[], lows: number[], closes: number[], period = 14): number {
  const hh = Math.max(...highs.slice(-period));
  const ll = Math.min(...lows.slice(-period));
  if (hh === ll) return -50;
  return ((hh - closes[closes.length - 1]) / (hh - ll)) * -100;
}

// ─── MASTER: Calculate All Indicators ───
export function calculateAllIndicators(data: OHLCV[]): Indicators | null {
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
    // Trend
    ema9: ema(closes, 9),
    ema21: ema(closes, 21),
    ema50: ema(closes, 50),
    ema100: ema(closes, 100),
    ema200: ema(closes, 200),
    sma20: sma(closes, 20),
    sma50: sma(closes, 50),
    sma200: sma(closes, 200),
    macd: macdResult.macd,
    macdSignal: macdResult.signal,
    macdHistogram: macdResult.histogram,
    adx: adxResult.adx,
    plusDI: adxResult.plusDI,
    minusDI: adxResult.minusDI,
    // Momentum
    rsi14: calcRSI(closes, 14),
    rsi21: calcRSI(closes, 21),
    stochasticK: stochResult.k,
    stochasticD: stochResult.d,
    cci: calcCCI(highs, lows, closes),
    mfi: calcMFI(highs, lows, closes, volumes),
    williamsR: calcWilliamsR(highs, lows, closes),
    // Volatility
    bollingerUpper: bbResult.upper,
    bollingerMiddle: bbResult.middle,
    bollingerLower: bbResult.lower,
    bollingerPctB: bbResult.pctB,
    atr14: atr,
    atrPercentile: calcATRPercentile(highs, lows, closes),
    keltnerUpper: keltnerResult.upper,
    keltnerLower: keltnerResult.lower,
    donchianUpper: donchianResult.upper,
    donchianLower: donchianResult.lower,
    // Volume
    obv: calcOBV(closes, volumes),
    vwap: calcVWAP(highs, lows, closes, volumes),
    volumeAvg20: sma(volumes, 20),
    volumeRate: volumes[volumes.length - 1] / (sma(volumes, 20) || 1),
  };
}

// ─── Market Regime Detection ───
export type MarketRegime = 'TRENDING' | 'RANGING' | 'VOLATILE' | 'QUIET';

export function detectMarketRegime(indicators: Indicators): MarketRegime {
  if (indicators.adx > 25 && indicators.atrPercentile > 40 && indicators.atrPercentile < 75) {
    return 'TRENDING';
  }
  if (indicators.adx < 20 && indicators.bollingerPctB > 0.2 && indicators.bollingerPctB < 0.8) {
    return 'RANGING';
  }
  if (indicators.atrPercentile > 80 || indicators.cci > 200 || indicators.cci < -200) {
    return 'VOLATILE';
  }
  if (indicators.atrPercentile < 20 && indicators.adx < 18) {
    return 'QUIET';
  }
  return indicators.adx > 22 ? 'TRENDING' : 'RANGING';
}
