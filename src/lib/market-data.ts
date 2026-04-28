// ─── Generate Realistic Candlestick Data ───
import type { OHLCV } from './indicators';

export function generateHistoricalCandles(
  basePrice: number,
  count: number,
  intervalMs: number = 900000, // 15min default
  volatility: number = 0.003
): OHLCV[] {
  const candles: OHLCV[] = [];
  let price = basePrice;
  const now = Date.now();
  const startTime = now - count * intervalMs;

  // Trend bias (slight upward or downward drift)
  const trendBias = (Math.random() - 0.48) * 0.0002;

  for (let i = 0; i < count; i++) {
    const time = startTime + i * intervalMs;
    const change = (Math.random() - 0.5) * 2 * volatility * price;
    const open = price;
    const close = price + change + trendBias * price;
    const highExtra = Math.random() * volatility * price * 0.5;
    const lowExtra = Math.random() * volatility * price * 0.5;
    const high = Math.max(open, close) + highExtra;
    const low = Math.min(open, close) - lowExtra;
    const volume = (500 + Math.random() * 2000) * (1 + Math.abs(change / price) * 50);

    candles.push({
      time,
      open: Math.round(open * 100) / 100,
      high: Math.round(high * 100) / 100,
      low: Math.round(low * 100) / 100,
      close: Math.round(close * 100) / 100,
      volume: Math.round(volume * 100) / 100,
    });

    price = close;
  }

  return candles;
}

export function generateNextCandle(lastCandle: OHLCV, volatility: number = 0.003): OHLCV {
  const change = (Math.random() - 0.5) * 2 * volatility * lastCandle.close;
  const open = lastCandle.close;
  const close = open + change;
  const highExtra = Math.random() * volatility * open * 0.5;
  const lowExtra = Math.random() * volatility * open * 0.5;
  const high = Math.max(open, close) + highExtra;
  const low = Math.min(open, close) - lowExtra;
  const volume = (500 + Math.random() * 2000) * (1 + Math.abs(change / open) * 50);

  return {
    time: lastCandle.time + 900000, // 15min
    open: Math.round(open * 100) / 100,
    high: Math.round(high * 100) / 100,
    low: Math.round(low * 100) / 100,
    close: Math.round(close * 100) / 100,
    volume: Math.round(volume * 100) / 100,
  };
}

export function generateOrderBook(midPrice: number, levels: number = 15) {
  const bids = [];
  const asks = [];
  let bidTotal = 0;
  let askTotal = 0;
  const spread = midPrice * 0.0001; // 0.01% spread

  for (let i = 0; i < levels; i++) {
    const bidPrice = midPrice - spread / 2 - i * midPrice * 0.0001 * (1 + Math.random() * 0.5);
    const askPrice = midPrice + spread / 2 + i * midPrice * 0.0001 * (1 + Math.random() * 0.5);
    const bidAmount = (0.01 + Math.random() * 2) * (1 - i * 0.03);
    const askAmount = (0.01 + Math.random() * 2) * (1 - i * 0.03);
    bidTotal += bidAmount;
    askTotal += askAmount;
    bids.push({ price: Math.round(bidPrice * 100) / 100, amount: Math.round(bidAmount * 10000) / 10000, total: Math.round(bidTotal * 10000) / 10000 });
    asks.push({ price: Math.round(askPrice * 100) / 100, amount: Math.round(askAmount * 10000) / 10000, total: Math.round(askTotal * 10000) / 10000 });
  }

  return { bids, asks };
}

// Generate mock trades for performance tracking
export function generateMockTrades(count: number = 50) {
  const trades = [];
  let balance = 10000;
  const symbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];
  const strategies = ['trend_following', 'mean_reversion', 'breakout', 'smc'] as const;
  const qualities = ['A+', 'A', 'B', 'C'] as const;

  for (let i = 0; i < count; i++) {
    const symbol = symbols[Math.floor(Math.random() * symbols.length)];
    const strategy = strategies[Math.floor(Math.random() * strategies.length)];
    const quality = qualities[Math.floor(Math.random() * qualities.length)];
    const direction = Math.random() > 0.5 ? 'LONG' : 'SHORT';
    const basePrice = symbol === 'BTCUSDT' ? 67000 + Math.random() * 3000 : symbol === 'ETHUSDT' ? 3400 + Math.random() * 200 : 170 + Math.random() * 30;
    const entryPrice = basePrice;
    const isWin = Math.random() > 0.45;
    const pnlPercent = isWin ? 0.5 + Math.random() * 3 : -(0.3 + Math.random() * 1.5);
    const pnl = balance * (pnlPercent / 100);
    balance += pnl;
    const daysAgo = count - i;

    trades.push({
      id: `trade_${i}`,
      symbol,
      direction,
      strategy,
      entryPrice,
      exitPrice: direction === 'LONG' ? entryPrice * (1 + pnlPercent / 100) : entryPrice * (1 - pnlPercent / 100),
      stopLoss: direction === 'LONG' ? entryPrice * 0.99 : entryPrice * 1.01,
      takeProfit: direction === 'LONG' ? entryPrice * 1.03 : entryPrice * 0.97,
      positionSize: Math.round(balance * 0.05 / entryPrice * 100) / 100,
      leverage: 3,
      pnl: Math.round(pnl * 100) / 100,
      pnlPercent: Math.round(pnlPercent * 100) / 100,
      riskReward: isWin ? 2 + Math.random() * 2 : 0.5 + Math.random(),
      quality,
      regime: Math.random() > 0.5 ? 'TRENDING' : 'RANGING',
      mae: Math.round((0.1 + Math.random() * 0.8) * 100) / 100,
      mfe: Math.round((0.5 + Math.random() * 3) * 100) / 100,
      holdTime: Math.round(15 + Math.random() * 1440),
      status: 'closed' as const,
      enteredAt: new Date(Date.now() - daysAgo * 86400000 - Math.random() * 43200000).toISOString(),
      closedAt: new Date(Date.now() - daysAgo * 86400000 + Math.random() * 43200000).toISOString(),
      createdAt: new Date(Date.now() - daysAgo * 86400000).toISOString(),
    });
  }

  return trades.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}
