import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const symbol = 'BTCUSDT';
    const tf = '15m';

    // Fetch current market data
    const marketRes = await fetch(
      `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${tf}&limit=50`
    );
    if (!marketRes.ok) {
      return NextResponse.json({ _degraded: true, plan: generateFallbackPlan() });
    }
    const klines = await marketRes.json();

    const closes = klines.map((k: any[]) => parseFloat(k[4]));
    const volumes = klines.map((k: any[]) => parseFloat(k[5]));
    const currentPrice = closes[closes.length - 1];
    const high24h = Math.max(...klines.map((k: any[]) => parseFloat(k[2])));
    const low24h = Math.min(...klines.map((k: any[]) => parseFloat(k[3])));
    const avgVolume = volumes.reduce((a: number, b: number) => a + b, 0) / volumes.length;

    // Simple trend detection
    const shortMA = closes.slice(-10).reduce((a: number, b: number) => a + b, 0) / 10;
    const longMA = closes.slice(-30).reduce((a: number, b: number) => a + b, 0) / 30;
    const trend = shortMA > longMA ? 'BULLISH' : shortMA < longMA ? 'BEARISH' : 'NEUTRAL';
    const trendStrength = Math.abs((shortMA - longMA) / longMA * 100);

    // Price levels
    const support = low24h * 0.998;
    const resistance = high24h * 1.002;

    // RSI approximation
    let gains = 0, losses = 0;
    for (let i = 1; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff > 0) gains += diff;
      else losses -= diff;
    }
    const avgGain = gains / 13;
    const avgLoss = losses / 13;
    const rs = avgLoss === 0 ? 100 : avgGain / avgLoss;
    const rsi = 100 - 100 / (1 + rs);

    // Generate plan
    const plan = {
      date: new Date().toISOString().split('T')[0],
      symbol,
      timeframe: tf,
      marketAnalysis: {
        trend,
        trendStrength: trendStrength.toFixed(2) + '%',
        rsi: rsi.toFixed(1),
        currentPrice,
        support: support.toFixed(2),
        resistance: resistance.toFixed(2),
        high24h,
        low24h,
        volumeProfile: volumes[volumes.length - 1] > avgVolume ? 'ABOVE_AVERAGE' : 'BELOW_AVERAGE',
      },
      recommendations: [] as Array<{type: string; entry: string; stopLoss: string; takeProfit: string[]; confidence: number; reasoning: string}>,
      keyLevels: {
        support: [support.toFixed(2), (low24h * 0.995).toFixed(2)],
        resistance: [resistance.toFixed(2), (high24h * 1.005).toFixed(2)],
      },
      riskParameters: {
        stopLossZone: (currentPrice * 0.985).toFixed(2),
        takeProfitZone: (currentPrice * 1.015).toFixed(2),
        maxRiskPerTrade: '1%',
        dailyLossLimit: '5%',
      },
      psychologicalNotes: trend === 'BULLISH'
        ? 'Market showing bullish momentum. Focus on long setups at support levels with proper risk management. Avoid chasing pumps.'
        : trend === 'BEARISH'
        ? 'Bearish pressure detected. Consider short setups or stay in cash. Wait for clear reversal signals before entering longs.'
        : 'Market is indecisive. Reduce position sizes and wait for clear directional bias before committing capital.',
    };

    // Add trading ideas
    if (trend === 'BULLISH' && rsi < 60) {
      plan.recommendations.push({
        type: 'LONG',
        entry: (currentPrice * 0.998).toFixed(2),
        stopLoss: (currentPrice * 0.985).toFixed(2),
        takeProfit: [resistance, (high24h * 1.005)].map((p: number | string) => String(p)),
        confidence: Math.min(60 + trendStrength * 5, 85),
        reasoning: `Bullish trend with RSI at ${rsi.toFixed(1)} — room to run before overbought`,
      });
    } else if (trend === 'BEARISH' && rsi > 40) {
      plan.recommendations.push({
        type: 'SHORT',
        entry: (currentPrice * 1.002).toFixed(2),
        stopLoss: (currentPrice * 1.015).toFixed(2),
        takeProfit: [support, (low24h * 0.995)].map((p: number | string) => String(p)),
        confidence: Math.min(60 + trendStrength * 5, 85),
        reasoning: `Bearish trend with RSI at ${rsi.toFixed(1)} — downside momentum intact`,
      });
    } else {
      plan.recommendations.push({
        type: 'WAIT',
        entry: '—',
        stopLoss: '—',
        takeProfit: ['—'],
        confidence: 30,
        reasoning: 'No clear directional bias. Wait for breakout confirmation or trend reversal.',
      });
    }

    return NextResponse.json(plan);
  } catch (error) {
    console.error('Daily plan error:', error);
    return NextResponse.json({ _degraded: true, plan: generateFallbackPlan() });
  }
}

function generateFallbackPlan() {
  return {
    date: new Date().toISOString().split('T')[0],
    symbol: 'BTCUSDT',
    timeframe: '15m',
    marketAnalysis: {
      trend: 'NEUTRAL',
      trendStrength: '0%',
      rsi: '50',
      currentPrice: 0,
      support: '0',
      resistance: '0',
      volumeProfile: 'UNKNOWN',
    },
    recommendations: [{ type: 'WAIT', entry: '—', stopLoss: '—', takeProfit: ['—'], confidence: 0, reasoning: 'Market data unavailable' }],
    keyLevels: { support: [], resistance: [] },
    riskParameters: { stopLossZone: '0', takeProfitZone: '0', maxRiskPerTrade: '1%', dailyLossLimit: '5%' },
    psychologicalNotes: 'Unable to fetch live data. Review manually before trading.',
  };
}
