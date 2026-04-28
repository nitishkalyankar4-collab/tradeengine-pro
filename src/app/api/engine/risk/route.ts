import { NextResponse } from 'next/server';

// ─── Deterministic seed so risk metrics don't flicker ───
let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

// Generate mock trades once (deterministic)
function generateMockTrades() {
  seed = 42; // Reset seed for consistency within a request
  const trades: { pnl: number; date: string }[] = [];
  const now = Date.now();
  for (let i = 0; i < 100; i++) {
    trades.push({
      pnl: (seededRandom() - 0.42) * 200,
      date: new Date(now - (100 - i) * 86400000).toISOString(),
    });
  }
  return trades;
}

const cache = new Map<string, { data: unknown; ts: number }>();

export async function GET() {
  try {
    const cacheKey = 'risk';
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - (cached as { ts: number }).ts < 25000) return NextResponse.json(cached.data);

    const mockTrades = generateMockTrades();
    const todayStr = new Date().toDateString();

    // Single pass for all calculations
    let runningTotal = 10000, peak = 10000, maxDD = 0, dailyDD = 0;
    let dailyPeak = 10000, dailyPnl = 0, weeklyPnl = 0, monthlyPnl = 0;
    let maxConsecLosses = 0, maxConsecWins = 0, curLosses = 0, curWins = 0;
    let wins = 0, losses = 0, grossProfit = 0, grossLoss = 0;
    const returns: number[] = [];

    for (const trade of mockTrades) {
      runningTotal += trade.pnl;
      if (runningTotal > peak) peak = runningTotal;
      const dd = ((peak - runningTotal) / peak) * 100;
      if (dd > maxDD) maxDD = dd;

      const tradeDate = new Date(trade.date);
      if (tradeDate.toDateString() === todayStr) {
        dailyPnl += trade.pnl;
        if (runningTotal > dailyPeak) dailyPeak = runningTotal;
        const dd2 = ((dailyPeak - runningTotal) / dailyPeak) * 100;
        if (dd2 > dailyDD) dailyDD = dd2;
      }
      const ageMs = Date.now() - tradeDate.getTime();
      if (ageMs < 7 * 86400000) weeklyPnl += trade.pnl;
      if (ageMs < 30 * 86400000) monthlyPnl += trade.pnl;

      if (trade.pnl > 0) { wins++; curLosses = 0; curWins++; maxConsecWins = Math.max(maxConsecWins, curWins); grossProfit += trade.pnl; }
      else if (trade.pnl < 0) { losses++; curWins = 0; curLosses++; maxConsecLosses = Math.max(maxConsecLosses, curLosses); grossLoss += Math.abs(trade.pnl); }

      returns.push(trade.pnl / 10000);
    }

    const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const stdDev = Math.sqrt(returns.reduce((s, r) => s + (r - avgReturn) ** 2, 0) / returns.length);
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;
    const downsideReturns = returns.filter(r => r < 0);
    const downsideDev = Math.sqrt(downsideReturns.reduce((s, r) => s + r * r, 0) / (downsideReturns.length || 1));
    const sortinoRatio = downsideDev > 0 ? (avgReturn / downsideDev) * Math.sqrt(252) : 0;

    const result = {
      dailyPnl: Math.round(dailyPnl * 100) / 100,
      dailyPnlPercent: Math.round((dailyPnl / 10000) * 10000) / 100,
      weeklyPnl: Math.round(weeklyPnl * 100) / 100,
      monthlyPnl: Math.round(monthlyPnl * 100) / 100,
      dailyDrawdown: Math.round(dailyDD * 100) / 100,
      weeklyDrawdown: Math.round(maxDD * 50) / 100,
      monthlyDrawdown: Math.round(maxDD * 100) / 100,
      maxDrawdown: Math.round(maxDD * 100) / 100,
      openPositions: 1,
      deployedCapital: Math.round(2500),
      deployedPercent: 25,
      dailyRiskUsed: Math.round(35),
      dailyRiskBudget: 100,
      var95: Math.round(280),
      sharpeRatio: Math.round(sharpeRatio * 100) / 100,
      sortinoRatio: Math.round(sortinoRatio * 100) / 100,
      calmarRatio: maxDD > 0 ? Math.round((sharpeRatio * 0.6) * 100) / 100 : 0,
      consecutiveLosses: curLosses,
      consecutiveWins: curWins,
      maxConsecutiveLosses: maxConsecLosses,
      maxConsecutiveWins: maxConsecWins,
      killSwitchActive: false,
      killSwitchReason: '',
      tradingEnabled: dailyDD < 3,
      reducedSizing: dailyDD > 2,
      sizingReduction: dailyDD > 2 ? 0.5 : 1,
      winRate: Math.round((wins / mockTrades.length) * 10000) / 100,
      profitFactor: grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : 0,
      avgWin: wins > 0 ? Math.round((grossProfit / wins) * 100) / 100 : 0,
      avgLoss: losses > 0 ? Math.round((grossLoss / losses) * 100) / 100 : 0,
      expectancy: Math.round((avgReturn * 10000) * 100) / 100,
      totalTrades: mockTrades.length,
      winningTrades: wins,
      losingTrades: losses,
    };

    cache.set(cacheKey, { data: result, ts: Date.now() });
    return NextResponse.json(result);
  } catch (error) {
    console.error('[risk]', error);
    return NextResponse.json({ error: 'Risk calculation failed' }, { status: 500 });
  }
}
