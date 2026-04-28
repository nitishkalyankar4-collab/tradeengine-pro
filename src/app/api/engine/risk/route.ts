import { NextResponse } from 'next/server';

export async function GET() {
  // Simulated risk state - in production, this would calculate from actual positions
  const mockTrades = Array.from({ length: 100 }, (_, i) => ({
    pnl: (Math.random() - 0.42) * 200, // Slightly positive bias
    date: new Date(Date.now() - (100 - i) * 86400000).toISOString(),
  }));

  const todayTrades = mockTrades.filter(t =>
    new Date(t.date).toDateString() === new Date().toDateString()
  );
  const weekTrades = mockTrades.filter(t => Date.now() - new Date(t.date).getTime() < 7 * 86400000);
  const monthTrades = mockTrades.filter(t => Date.now() - new Date(t.date).getTime() < 30 * 86400000);

  const dailyPnl = todayTrades.reduce((s, t) => s + t.pnl, 0);
  const weeklyPnl = weekTrades.reduce((s, t) => s + t.pnl, 0);
  const monthlyPnl = monthTrades.reduce((s, t) => s + t.pnl, 0);

  // Calculate drawdowns
  let runningTotal = 10000;
  let peak = runningTotal;
  let maxDD = 0;
  let dailyPeak = runningTotal;
  let dailyDD = 0;

  for (const trade of mockTrades) {
    runningTotal += trade.pnl;
    if (runningTotal > peak) peak = runningTotal;
    const dd = ((peak - runningTotal) / peak) * 100;
    if (dd > maxDD) maxDD = dd;
  }

  // Consecutive losses
  let maxConsecLosses = 0;
  let currentConsecLosses = 0;
  for (const trade of mockTrades) {
    if (trade.pnl < 0) { currentConsecLosses++; maxConsecLosses = Math.max(maxConsecLosses, currentConsecLosses); }
    else currentConsecLosses = 0;
  }

  // Consecutive wins
  let maxConsecWins = 0;
  let currentConsecWins = 0;
  for (const trade of mockTrades) {
    if (trade.pnl > 0) { currentConsecWins++; maxConsecWins = Math.max(maxConsecWins, currentConsecWins); }
    else currentConsecWins = 0;
  }

  const wins = mockTrades.filter(t => t.pnl > 0).length;
  const losses = mockTrades.filter(t => t.pnl < 0).length;
  const grossProfit = mockTrades.filter(t => t.pnl > 0).reduce((s, t) => s + t.pnl, 0);
  const grossLoss = Math.abs(mockTrades.filter(t => t.pnl < 0).reduce((s, t) => s + t.pnl, 0));
  const avgWin = wins > 0 ? grossProfit / wins : 0;
  const avgLoss = losses > 0 ? grossLoss / losses : 0;

  // Sharpe ratio approximation (annualized)
  const returns = mockTrades.map(t => t.pnl / 10000);
  const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
  const stdDev = Math.sqrt(returns.reduce((s, r) => s + Math.pow(r - avgReturn, 2), 0) / returns.length);
  const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;

  // Sortino ratio (only downside deviation)
  const downsideReturns = returns.filter(r => r < 0);
  const downsideDev = Math.sqrt(downsideReturns.reduce((s, r) => s + r * r, 0) / downsideReturns.length) || 1;
  const sortinoRatio = (avgReturn / downsideDev) * Math.sqrt(252);

  return NextResponse.json({
    dailyPnl: Math.round(dailyPnl * 100) / 100,
    dailyPnlPercent: Math.round((dailyPnl / 10000) * 10000) / 100,
    weeklyPnl: Math.round(weeklyPnl * 100) / 100,
    monthlyPnl: Math.round(monthlyPnl * 100) / 100,
    dailyDrawdown: Math.round(dailyDD * 100) / 100,
    weeklyDrawdown: Math.round(maxDD * 50) / 100,
    monthlyDrawdown: Math.round(maxDD * 100) / 100,
    maxDrawdown: Math.round(maxDD * 100) / 100,
    openPositions: Math.floor(Math.random() * 3),
    deployedCapital: Math.round(1000 + Math.random() * 2000),
    deployedPercent: Math.round(15 + Math.random() * 15),
    dailyRiskUsed: Math.round(30 + Math.random() * 40),
    dailyRiskBudget: 100,
    var95: Math.round(200 + Math.random() * 300),
    sharpeRatio: Math.round(sharpeRatio * 100) / 100,
    sortinoRatio: Math.round(sortinoRatio * 100) / 100,
    calmarRatio: Math.round((sharpeRatio * 0.8) * 100) / 100,
    consecutiveLosses: currentConsecLosses,
    consecutiveWins: currentConsecWins,
    maxConsecutiveLosses: maxConsecLosses,
    maxConsecutiveWins: maxConsecWins,
    killSwitchActive: false,
    killSwitchReason: '',
    tradingEnabled: true,
    reducedSizing: dailyDD > 2,
    sizingReduction: dailyDD > 2 ? 0.5 : 1,
    // Performance metrics
    winRate: Math.round((wins / mockTrades.length) * 10000) / 100,
    profitFactor: grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : 0,
    avgWin: Math.round(avgWin * 100) / 100,
    avgLoss: Math.round(avgLoss * 100) / 100,
    expectancy: Math.round((avgReturn * 10000) * 100) / 100,
    totalTrades: mockTrades.length,
    winningTrades: wins,
    losingTrades: losses,
  });
}
