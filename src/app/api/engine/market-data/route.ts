import { NextResponse } from 'next/server';
import { generateHistoricalCandles, generateOrderBook } from '@/lib/market-data';
import { calculateAllIndicators } from '@/lib/indicators';

// ─── Seeded deterministic data per session ───
const basePrices: Record<string, number> = {
  BTCUSDT: 67542.18,
  ETHUSDT: 3451.37,
  SOLUSDT: 172.84,
  BNBUSDT: 587.23,
  XRPUSDT: 0.5831,
};

const volatilityMap: Record<string, number> = {
  '1m': 0.001, '5m': 0.002, '15m': 0.003, '1h': 0.005, '4h': 0.008, '1d': 0.015,
};

const intervalMs: Record<string, number> = {
  '1m': 60000, '5m': 300000, '15m': 900000, '1h': 3600000, '4h': 14400000, '1d': 86400000,
};

// Simple in-memory cache
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL = 3000; // 3 seconds

function getCached(key: string): unknown | null {
  const entry = cache.get(key);
  if (entry && Date.now() - entry.ts < CACHE_TTL) return entry.data;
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
    const cached = getCached(cacheKey);
    if (cached) return NextResponse.json(cached);

    const basePrice = basePrices[symbol] || 67542.18;
    const volatility = volatilityMap[timeframe] || 0.003;
    const interval = intervalMs[timeframe] || 900000;

    const candles = generateHistoricalCandles(basePrice, count, interval, volatility);
    const indicators = calculateAllIndicators(candles);
    const lastCandle = candles[candles.length - 1];
    const orderBook = lastCandle ? generateOrderBook(lastCandle.close, 15) : { bids: [], asks: [] };

    const firstPrice = candles[0]?.open || basePrice;
    const lastPrice = lastCandle?.close || basePrice;
    const change24h = ((lastPrice - firstPrice) / firstPrice) * 100;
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
  } catch (error) {
    console.error('[market-data]', error);
    return NextResponse.json({ error: 'Failed to generate market data' }, { status: 500 });
  }
}
