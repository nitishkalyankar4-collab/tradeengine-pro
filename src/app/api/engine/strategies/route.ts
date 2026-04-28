import { NextResponse } from 'next/server';
import { fetchBinanceKlines } from '@/lib/market-data';
import { calculateAllIndicators, detectMarketRegime } from '@/lib/indicators';
import { runAllStrategies } from '@/lib/strategies';

const cache = new Map<string, { data: unknown; ts: number }>();
function getCached(key: string) {
  const e = cache.get(key);
  if (e && Date.now() - e.ts < 30000) return e.data;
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

    // Fetch real candle data from Binance
    const candles = await fetchBinanceKlines(symbol, timeframe, 200);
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
