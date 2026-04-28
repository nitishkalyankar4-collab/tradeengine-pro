import { NextResponse } from 'next/server';
import { generateHistoricalCandles, generateOrderBook } from '@/lib/market-data';
import { calculateAllIndicators } from '@/lib/indicators';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol') || 'BTCUSDT';
  const timeframe = searchParams.get('timeframe') || '15m';
  const count = parseInt(searchParams.get('count') || '200');

  // Base prices for different symbols
  const basePrices: Record<string, number> = {
    BTCUSDT: 67500 + (Math.random() - 0.5) * 500,
    ETHUSDT: 3450 + (Math.random() - 0.5) * 100,
    SOLUSDT: 175 + (Math.random() - 0.5) * 10,
    BNBUSDT: 580 + (Math.random() - 0.5) * 20,
    XRPUSDT: 0.58 + (Math.random() - 0.5) * 0.05,
  };

  // Timeframe multipliers for volatility
  const volatilityMap: Record<string, number> = {
    '1m': 0.001, '5m': 0.002, '15m': 0.003, '1h': 0.005, '4h': 0.008, '1d': 0.015,
  };

  const intervalMs: Record<string, number> = {
    '1m': 60000, '5m': 300000, '15m': 900000, '1h': 3600000, '4h': 14400000, '1d': 86400000,
  };

  const basePrice = basePrices[symbol] || 67500;
  const volatility = volatilityMap[timeframe] || 0.003;
  const interval = intervalMs[timeframe] || 900000;

  const candles = generateHistoricalCandles(basePrice, count, interval, volatility);
  const indicators = calculateAllIndicators(candles);
  const orderBook = generateOrderBook(candles[candles.length - 1].close, 15);

  // Calculate 24h change
  const firstPrice = candles[0].open;
  const lastPrice = candles[candles.length - 1].close;
  const change24h = ((lastPrice - firstPrice) / firstPrice) * 100;
  const high24h = Math.max(...candles.map(c => c.high));
  const low24h = Math.min(...candles.map(c => c.low));
  const volume24h = candles.reduce((s, c) => s + c.volume, 0);

  return NextResponse.json({
    symbol,
    timeframe,
    candles,
    currentPrice: lastPrice,
    change24h: Math.round(change24h * 100) / 100,
    high24h,
    low24h,
    volume24h,
    indicators,
    orderBook,
  });
}
