import { NextResponse } from 'next/server';
import { runAllStrategies } from '@/lib/strategies';
import { calculateAllIndicators, detectMarketRegime } from '@/lib/indicators';
import { generateHistoricalCandles } from '@/lib/market-data';

const basePrices: Record<string, number> = {
  BTCUSDT: 67542.18, ETHUSDT: 3451.37, SOLUSDT: 172.84,
};

const volatilityMap: Record<string, number> = {
  '1m': 0.001, '5m': 0.002, '15m': 0.003, '1h': 0.005, '4h': 0.008, '1d': 0.015,
};

const intervalMs: Record<string, number> = {
  '1m': 60000, '5m': 300000, '15m': 900000, '1h': 3600000, '4h': 14400000, '1d': 86400000,
};

const cache = new Map<string, { data: unknown; ts: number }>();
function getCached(key: string) {
  const e = cache.get(key);
  if (e && Date.now() - e.ts < 8000) return e.data;
  return null;
}
function setCache(key: string, data: unknown) {
  cache.set(key, { data, ts: Date.now() });
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = searchParams.get('symbol') || 'BTCUSDT';
    const timeframe = searchParams.get('timeframe') || '15m';

    const cacheKey = `strategies-${symbol}-${timeframe}`;
    const cached = getCached(cacheKey);
    if (cached) return NextResponse.json(cached);

    const basePrice = basePrices[symbol] || 67542.18;
    const volatility = volatilityMap[timeframe] || 0.003;
    const interval = intervalMs[timeframe] || 900000;

    const candles = generateHistoricalCandles(basePrice, 200, interval, volatility);
    const indicators = calculateAllIndicators(candles);

    if (!indicators) {
      return NextResponse.json({ signals: [], regime: 'QUIET', indicators: null });
    }

    const signals = runAllStrategies(candles, indicators, symbol, timeframe);
    const regime = detectMarketRegime(indicators);

    const result = { signals, indicators, regime, timestamp: Date.now() };
    setCache(cacheKey, result);
    return NextResponse.json(result);
  } catch (error) {
    console.error('[strategies]', error);
    return NextResponse.json({ signals: [], error: 'Strategy engine error' }, { status: 500 });
  }
}
