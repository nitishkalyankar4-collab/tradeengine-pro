import { NextResponse } from 'next/server';
import { runAllStrategies } from '@/lib/strategies';
import { calculateAllIndicators } from '@/lib/indicators';
import { generateHistoricalCandles } from '@/lib/market-data';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const symbol = searchParams.get('symbol') || 'BTCUSDT';
  const timeframe = searchParams.get('timeframe') || '15m';

  const basePrices: Record<string, number> = {
    BTCUSDT: 67500 + (Math.random() - 0.5) * 500,
    ETHUSDT: 3450 + (Math.random() - 0.5) * 100,
    SOLUSDT: 175 + (Math.random() - 0.5) * 10,
  };

  const volatilityMap: Record<string, number> = {
    '1m': 0.001, '5m': 0.002, '15m': 0.003, '1h': 0.005, '4h': 0.008, '1d': 0.015,
  };

  const intervalMs: Record<string, number> = {
    '1m': 60000, '5m': 300000, '15m': 900000, '1h': 3600000, '4h': 14400000, '1d': 86400000,
  };

  const basePrice = basePrices[symbol] || 67500;
  const volatility = volatilityMap[timeframe] || 0.003;
  const interval = intervalMs[timeframe] || 900000;

  const candles = generateHistoricalCandles(basePrice, 200, interval, volatility);
  const indicators = calculateAllIndicators(candles);

  if (!indicators) {
    return NextResponse.json({ signals: [], error: 'Insufficient data' });
  }

  const signals = runAllStrategies(candles, indicators, symbol, timeframe);

  return NextResponse.json({
    signals,
    indicators,
    regime: indicators.adx > 25 ? 'TRENDING' : indicators.adx < 20 ? 'RANGING' : 'RANGING',
    timestamp: Date.now(),
  });
}
