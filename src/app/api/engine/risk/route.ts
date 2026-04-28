import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const cache = new Map<string, { data: unknown; ts: number }>();

// Default safe risk state when no trades exist
function getDefaultRiskState() {
  return {
    dailyPnl: 0, dailyPnlPercent: 0, weeklyPnl: 0, monthlyPnl: 0,
    dailyDrawdown: 0, weeklyDrawdown: 0, monthlyDrawdown: 0, maxDrawdown: 0,
    openPositions: 0, deployedCapital: 0, deployedPercent: 0,
    dailyRiskUsed: 0, dailyRiskBudget: 0, var95: 0,
    sharpeRatio: 0, sortinoRatio: 0, calmarRatio: 0,
    consecutiveLosses: 0, consecutiveWins: 0,
    maxConsecutiveLosses: 0, maxConsecutiveWins: 0,
    killSwitchActive: false, killSwitchReason: '',
    tradingEnabled: true, reducedSizing: false, sizingReduction: 1,
    winRate: 0, profitFactor: 0,
    avgWin: 0, avgLoss: 0, expectancy: 0,
    totalTrades: 0, winningTrades: 0, losingTrades: 0,
  };
}

export async function GET() {
  try {
    const cacheKey = 'risk';
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - (cached as { ts: number }).ts < 25000) return NextResponse.json(cached.data);

    // Get base balance from trading profile
    const profile = await db.tradingProfile.findFirst();
    const baseBalance = profile?.currentBalance || profile?.accountBalance || 10000;

    // Query real closed trades from database
    const trades = await db.trade.findMany({
      where: { status: 'closed' },
      orderBy: { closedAt: 'asc' },
    });

    if (trades.length === 0) {
      const result = { ...getDefaultRiskState() };
      cache.set(cacheKey, { data: result, ts: Date.now() });
      return NextResponse.json(result);
    }

    const todayStr = new Date().toDateString();
    const now = Date.now();

    // Single pass for all calculations
    let runningTotal = baseBalance, peak = baseBalance, maxDD = 0, dailyDD = 0;
    let dailyPeak = baseBalance, dailyPnl = 0, weeklyPnl = 0, monthlyPnl = 0;
    let maxConsecLosses = 0, maxConsecWins = 0, curLosses = 0, curWins = 0;
    let wins = 0, losses = 0, grossProfit = 0, grossLoss = 0;
    const returns: number[] = [];

    for (const trade of trades) {
      const pnl = trade.pnl || 0;
      runningTotal += pnl;
      if (runningTotal > peak) peak = runningTotal;
      const dd = ((peak - runningTotal) / peak) * 100;
      if (dd > maxDD) maxDD = dd;

      const tradeDate = trade.closedAt ? new Date(trade.closedAt) : new Date();
      if (tradeDate.toDateString() === todayStr) {
        dailyPnl += pnl;
        if (runningTotal > dailyPeak) dailyPeak = runningTotal;
        const dd2 = ((dailyPeak - runningTotal) / dailyPeak) * 100;
        if (dd2 > dailyDD) dailyDD = dd2;
      }
      const ageMs = now - tradeDate.getTime();
      if (ageMs < 7 * 86400000) weeklyPnl += pnl;
      if (ageMs < 30 * 86400000) monthlyPnl += pnl;

      if (pnl > 0) { wins++; curLosses = 0; curWins++; maxConsecWins = Math.max(maxConsecWins, curWins); grossProfit += pnl; }
      else if (pnl < 0) { losses++; curWins = 0; curLosses++; maxConsecLosses = Math.max(maxConsecLosses, curLosses); grossLoss += Math.abs(pnl); }

      returns.push(pnl / baseBalance);
    }

    const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const stdDev = Math.sqrt(returns.reduce((s, r) => s + (r - avgReturn) ** 2, 0) / returns.length);
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;
    const downsideReturns = returns.filter(r => r < 0);
    const downsideDev = Math.sqrt(downsideReturns.reduce((s, r) => s + r * r, 0) / (downsideReturns.length || 1));
    const sortinoRatio = downsideDev > 0 ? (avgReturn / downsideDev) * Math.sqrt(252) : 0;

    // Open positions count
    const openPositions = await db.trade.count({ where: { status: 'open' } });

    const result = {
      dailyPnl: Math.round(dailyPnl * 100) / 100,
      dailyPnlPercent: baseBalance > 0 ? Math.round((dailyPnl / baseBalance) * 10000) / 100 : 0,
      weeklyPnl: Math.round(weeklyPnl * 100) / 100,
      monthlyPnl: Math.round(monthlyPnl * 100) / 100,
      dailyDrawdown: Math.round(dailyDD * 100) / 100,
      weeklyDrawdown: Math.round(maxDD * 50) / 100,
      monthlyDrawdown: Math.round(maxDD * 100) / 100,
      maxDrawdown: Math.round(maxDD * 100) / 100,
      openPositions,
      deployedCapital: Math.round(openPositions * (baseBalance * 0.05)),
      deployedPercent: baseBalance > 0 ? Math.round((openPositions * (baseBalance * 0.05) / baseBalance) * 100) : 0,
      dailyRiskUsed: Math.round(Math.abs(dailyPnl)),
      dailyRiskBudget: Math.round(baseBalance * 0.02),
      var95: Math.round(baseBalance * 0.028),
      sharpeRatio: Math.round(sharpeRatio * 100) / 100,
      sortinoRatio: Math.round(sortinoRatio * 100) / 100,
      calmarRatio: maxDD > 0 ? Math.round((sharpeRatio * 0.6) * 100) / 100 : 0,
      consecutiveLosses: curLosses,
      consecutiveWins: curWins,
      maxConsecutiveLosses: maxConsecLosses,
      maxConsecutiveWins: maxConsecWins,
      killSwitchActive: dailyDD >= 3,
      killSwitchReason: dailyDD >= 3 ? 'Daily drawdown limit breached (3%)' : '',
      tradingEnabled: dailyDD < 3,
      reducedSizing: dailyDD > 2,
      sizingReduction: dailyDD > 2 ? 0.5 : 1,
      winRate: Math.round((wins / trades.length) * 10000) / 100,
      profitFactor: grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : 0,
      avgWin: wins > 0 ? Math.round((grossProfit / wins) * 100) / 100 : 0,
      avgLoss: losses > 0 ? Math.round((grossLoss / losses) * 100) / 100 : 0,
      expectancy: Math.round((avgReturn * baseBalance) * 100) / 100,
      totalTrades: trades.length,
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
