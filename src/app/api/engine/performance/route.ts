import { NextResponse } from 'next/server';

export async function GET() {
  // Generate realistic performance data
  const baseBalance = 10000;
  const trades = Array.from({ length: 150 }, (_, i) => {
    const isWin = Math.random() > 0.44;
    const pnl = isWin ? (50 + Math.random() * 300) : -(30 + Math.random() * 150);
    return { pnl, date: new Date(Date.now() - (150 - i) * 86400000).toISOString() };
  });

  // Calculate equity curve
  const equityCurve: { date: string; balance: number; pnl: number }[] = [];
  let balance = baseBalance;
  for (const trade of trades) {
    balance += trade.pnl;
    equityCurve.push({
      date: new Date(trade.date).toISOString().split('T')[0],
      balance: Math.round(balance * 100) / 100,
      pnl: Math.round(trade.pnl * 100) / 100,
    });
  }

  // Daily PnL data (last 30 days)
  const dailyPnlData = equityCurve.slice(-30);

  // Weekly returns
  const weeklyReturns: { week: string; return: number }[] = [];
  for (let i = 0; i < 12; i++) {
    const weekTrades = trades.slice(-(i + 1) * 7, -(i) * 7 || undefined);
    const weekPnl = weekTrades.reduce((s, t) => s + t.pnl, 0);
    const startBalance = baseBalance + trades.slice(0, Math.max(0, trades.length - (i + 1) * 7)).reduce((s, t) => s + t.pnl, 0);
    weeklyReturns.push({
      week: `W${12 - i}`,
      return: Math.round((weekPnl / startBalance) * 10000) / 100,
    });
  }

  // Calculate metrics
  const wins = trades.filter(t => t.pnl > 0);
  const losses = trades.filter(t => t.pnl < 0);
  const grossProfit = wins.reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(losses.reduce((s, t) => s + t.pnl, 0));

  // Max drawdown
  let peak = baseBalance;
  let maxDD = 0;
  let running = baseBalance;
  for (const trade of trades) {
    running += trade.pnl;
    if (running > peak) peak = running;
    const dd = ((peak - running) / peak) * 100;
    if (dd > maxDD) maxDD = dd;
  }

  // Sharpe ratio
  const returns = trades.map(t => t.pnl / baseBalance);
  const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
  const stdDev = Math.sqrt(returns.reduce((s, r) => s + Math.pow(r - avgReturn, 2), 0) / returns.length);

  // Ulcer index
  let ulcerSum = 0;
  let ulcerPeak = baseBalance;
  let ulcerRunning = baseBalance;
  for (const trade of trades) {
    ulcerRunning += trade.pnl;
    if (ulcerRunning > ulcerPeak) ulcerPeak = ulcerRunning;
    const dd = (ulcerPeak - ulcerRunning) / ulcerPeak * 100;
    ulcerSum += dd * dd;
  }
  const ulcerIndex = Math.sqrt(ulcerSum / trades.length);

  // Streaks
  let maxConsecLosses = 0, maxConsecWins = 0, currentLosses = 0, currentWins = 0;
  let currentStreak = 0;
  for (const trade of trades) {
    if (trade.pnl > 0) {
      currentWins++;
      currentLosses = 0;
      maxConsecWins = Math.max(maxConsecWins, currentWins);
      currentStreak = currentStreak > 0 ? currentStreak + 1 : 1;
    } else {
      currentLosses++;
      currentWins = 0;
      maxConsecLosses = Math.max(maxConsecLosses, currentLosses);
      currentStreak = currentStreak < 0 ? currentStreak - 1 : -1;
    }
  }

  const totalReturn = running - baseBalance;
  const months = 150 / 30;
  const cagr = Math.pow(baseBalance + totalReturn / baseBalance, 1 / (months / 12)) - 1;

  return NextResponse.json({
    totalReturn: Math.round(totalReturn * 100) / 100,
    totalReturnPercent: Math.round((totalReturn / baseBalance) * 10000) / 100,
    cagr: Math.round(cagr * 10000) / 100,
    sharpeRatio: stdDev > 0 ? Math.round((avgReturn / stdDev) * Math.sqrt(252) * 100) / 100 : 0,
    sortinoRatio: stdDev > 0 ? Math.round((avgReturn / (stdDev * 0.8)) * Math.sqrt(252) * 100) / 100 : 0,
    maxDrawdown: Math.round(maxDD * 100) / 100,
    maxDrawdownPercent: Math.round(maxDD * 100) / 100,
    calmarRatio: maxDD > 0 ? Math.round((cagr / (maxDD / 100)) * 100) / 100 : 0,
    winRate: Math.round((wins.length / trades.length) * 10000) / 100,
    profitFactor: grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : 0,
    expectancy: Math.round((avgReturn * baseBalance) * 100) / 100,
    avgWin: wins.length > 0 ? Math.round((grossProfit / wins.length) * 100) / 100 : 0,
    avgLoss: losses.length > 0 ? Math.round((grossLoss / losses.length) * 100) / 100 : 0,
    avgWinLossRatio: losses.length > 0 ? Math.round((grossProfit / wins.length) / (grossLoss / losses.length) * 100) / 100 : 0,
    avgHoldTime: 180, // minutes
    totalTrades: trades.length,
    winningTrades: wins.length,
    losingTrades: losses.length,
    bestTrade: wins.length > 0 ? Math.round(Math.max(...wins.map(t => t.pnl)) * 100) / 100 : 0,
    worstTrade: losses.length > 0 ? Math.round(Math.min(...losses.map(t => t.pnl)) * 100) / 100 : 0,
    recoveryFactor: maxDD > 0 ? Math.round((totalReturn / baseBalance / (maxDD / 100)) * 100) / 100 : 0,
    ulcerIndex: Math.round(ulcerIndex * 100) / 100,
    maxConsecutiveLosses: maxConsecLosses,
    maxConsecutiveWins: maxConsecWins,
    avgRR: 2.3,
    currentStreak,
    dailyPnlData,
    weeklyReturns,
    equityCurve: equityCurve.slice(-60),
  });
}
