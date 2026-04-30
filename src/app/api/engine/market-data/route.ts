import { NextResponse } from 'next/server';
import { fetchBinanceKlines, fetchBinanceOrderBook } from '@/lib/market-data';
import { calculateAllIndicators } from '@/lib/indicators';

// Simple in-memory cache
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL = 10000; // 10 seconds
const STALE_TTL = 60000; // 60 seconds — return stale data as fallback

function getCached(key: string): unknown | null {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < CACHE_TTL) return entry.data;
  return null;
}

function getStaleCached(key: string): unknown | null {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < STALE_TTL) return entry.data;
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
    const count = Math.min(Math.max(parseInt(searchParams.get('count') || '200') || 200, 10), 500);

    const cacheKey = `market-${symbol}-${timeframe}-${count}`;

    // Return fresh cache if available
    const cached = getCached(cacheKey);
    if (cached) return NextResponse.json(cached);

    // Try to fetch real data
    try {
      const candles = await fetchBinanceKlines(symbol, timeframe, count);
      if (!candles || candles.length === 0) {
        // Return stale cache if available
        const stale = getStaleCached(cacheKey);
        if (stale) return NextResponse.json(stale);
        return NextResponse.json({ error: 'No candle data available' }, { status: 503 });
      }

      const indicators = calculateAllIndicators(candles);
      const lastCandle = candles[candles.length - 1];
      let orderBook = { bids: [] as { price: number; amount: number; total: number }[], asks: [] as { price: number; amount: number; total: number }[] };

      try {
        orderBook = await fetchBinanceOrderBook(symbol, 15);
      } catch {
        // Order book fetch failed — use stale or empty
        const stale = getStaleCached(cacheKey) as any;
        if (stale?.orderBook) orderBook = stale.orderBook;
      }

      const firstPrice = candles[0]?.open || lastCandle?.close || 0;
      const lastPrice = lastCandle?.close || 0;
      const change24h = firstPrice > 0 ? ((lastPrice - firstPrice) / firstPrice) * 100 : 0;
      let high24h = 0, low24h = Infinity, volume24h = 0;
      for (const c of candles) {
        if (c.high > high24h) high24h = c.high;
        if (c.low < low24h) low24h = c.low;
        volume24h += c.volume;
      }
      if (low24h === Infinity) low24h = 0;

      const result = {
        symbol, timeframe, candles, currentPrice: lastPrice,
        change24h: Math.round(change24h * 100) / 100,
        high24h, low24h, volume24h, indicators, orderBook,
      };

      setCache(cacheKey, result);
      return NextResponse.json(result);
    } catch (fetchError) {
      // Binance fetch failed — try stale cache
      const stale = getStaleCached(cacheKey);
      if (stale) return NextResponse.json(stale);

      // Return safe defaults so the UI doesn't break
      return NextResponse.json({
        symbol, timeframe, candles: [], currentPrice: 0,
        change24h: 0, high24h: 0, low24h: 0, volume24h: 0,
        indicators: null, orderBook: { bids: [], asks: [] },
        _degraded: true,
      });
    }
  } catch (error) {
    return NextResponse.json({
      candles: [], currentPrice: 0, change24h: 0,
      high24h: 0, low24h: 0, volume24h: 0,
      indicators: null, orderBook: { bids: [], asks: [] },
      _degraded: true,
    });
  }
}
