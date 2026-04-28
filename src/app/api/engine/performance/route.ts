import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

const cache = new Map<string, { data: unknown; ts: number }>();

// Default safe performance metrics when no trades exist
function getDefaultPerformance() {
  return {
    totalReturn: 0, totalReturnPercent: 0, cagr: 0,
    sharpeRatio: 0, sortinoRatio: 0,
    maxDrawdown: 0, maxDrawdownPercent: 0, calmarRatio: 0,
    winRate: 0, profitFactor: 0, expectancy: 0,
    avgWin: 0, avgLoss: 0, avgWinLossRatio: 0,
    avgHoldTime: 0, totalTrades: 0, winningTrades: 0, losingTrades: 0,
    bestTrade: 0, worstTrade: 0, recoveryFactor: 0,
    ulcerIndex: 0, maxConsecutiveLosses: 0, maxConsecutiveWins: 0,
    avgRR: 0, currentStreak: 0,
    equityCurve: [], dailyPnlData: [], weeklyReturns: [],
  };
}

export async function GET() {
  try {
    const cacheKey = 'performance';
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - (cached as { ts: number }).ts < 55000) return NextResponse.json(cached.data);

    // Get base balance from trading profile
    const profile = await db.tradingProfile.findFirst();
    const baseBalance = profile?.currentBalance || profile?.accountBalance || 10000;

    // Query real closed trades from database (chronological order)
    const trades = await db.trade.findMany({
      where: { status: 'closed' },
      orderBy: { closedAt: 'asc' },
    });

    if (trades.length === 0) {
      const result = { ...getDefaultPerformance() };
      cache.set(cacheKey, { data: result, ts: Date.now() });
      return NextResponse.json(result);
    }

    // Single pass equity curve + metrics
    const equityCurve: { date: string; balance: number; pnl: number }[] = [];
    let balance = baseBalance, peak = baseBalance, maxDD = 0;
    let ulcerSum = 0, ulcerPeak = baseBalance;
    let maxConsecLosses = 0, maxConsecWins = 0, curL = 0, curW = 0, currentStreak = 0;
    let wins = 0, losses = 0, grossProfit = 0, grossLoss = 0;

    for (const trade of trades) {
      const pnl = trade.pnl || 0;
      balance += pnl;
      const date = trade.closedAt ? trade.closedAt.toISOString().split('T')[0] : new Date().toISOString().split('T')[0];
      equityCurve.push({ date, balance: Math.round(balance * 100) / 100, pnl: Math.round(pnl * 100) / 100 });
      if (balance > peak) peak = balance;
      const dd = ((peak - balance) / peak) * 100;
      if (dd > maxDD) maxDD = dd;
      if (balance > ulcerPeak) ulcerPeak = balance;
      ulcerSum += ((ulcerPeak - balance) / ulcerPeak * 100) ** 2;

      if (pnl > 0) { wins++; curL = 0; curW++; maxConsecWins = Math.max(maxConsecWins, curW); grossProfit += pnl; currentStreak = currentStreak > 0 ? currentStreak + 1 : 1; }
      else if (pnl < 0) { losses++; curW = 0; curL++; maxConsecLosses = Math.max(maxConsecLosses, curL); grossLoss += Math.abs(pnl); currentStreak = currentStreak < 0 ? currentStreak - 1 : -1; }
    }

    const totalReturn = balance - baseBalance;
    const returns = trades.map(t => (t.pnl || 0) / baseBalance);
    const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const stdDev = Math.sqrt(returns.reduce((s, r) => s + (r - avgReturn) ** 2, 0) / returns.length);
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;
    const downsideDev = Math.sqrt(returns.filter(r => r < 0).reduce((s, r) => s + r * r, 0) / (returns.filter(r => r < 0).length || 1));
    const sortinoRatio = downsideDev > 0 ? (avgReturn / downsideDev) * Math.sqrt(252) : 0;

    // Calculate time span for CAGR
    const firstDate = trades[0]?.closedAt;
    const lastDate = trades[trades.length - 1]?.closedAt;
    const daysDiff = firstDate && lastDate ? (lastDate.getTime() - firstDate.getTime()) / 86400000 : trades.length;
    const years = daysDiff / 365;
    const cagr = years > 0 ? Math.pow((baseBalance + totalReturn) / baseBalance, 1 / years) - 1 : 0;

    // Daily PnL (last 30 days)
    const dailyPnlData = equityCurve.slice(-30).map(e => ({ date: e.date, pnl: e.pnl }));

    // Weekly returns (last 12 weeks)
    const weeklyReturns: { week: string; return: number }[] = [];
    for (let i = 0; i < 12 && i * 7 < equityCurve.length; i++) {
      const startIdx = Math.max(0, equityCurve.length - (i + 1) * 7);
      const endIdx = Math.max(0, equityCurve.length - i * 7);
      if (startIdx >= endIdx) continue;
      const startBal = equityCurve[startIdx]?.balance || baseBalance;
      const endBal = equityCurve[endIdx - 1]?.balance || startBal;
      weeklyReturns.push({ week: `W${12 - i}`, return: Math.round(((endBal - startBal) / startBal) * 10000) / 100 });
    }

    // Best/worst trades
    const allPnls = trades.map(t => t.pnl || 0);
    const winningPnls = allPnls.filter(p => p > 0);
    const losingPnls = allPnls.filter(p => p < 0);

    const result = {
      totalReturn: Math.round(totalReturn * 100) / 100,
      totalReturnPercent: Math.round((totalReturn / baseBalance) * 10000) / 100,
      cagr: Math.round(cagr * 10000) / 100,
      sharpeRatio: Math.round(sharpeRatio * 100) / 100,
      sortinoRatio: Math.round(sortinoRatio * 100) / 100,
      maxDrawdown: Math.round(maxDD * 100) / 100,
      maxDrawdownPercent: Math.round(maxDD * 100) / 100,
      calmarRatio: maxDD > 0 ? Math.round((cagr / (maxDD / 100)) * 100) / 100 : 0,
      winRate: Math.round((wins / trades.length) * 10000) / 100,
      profitFactor: grossLoss > 0 ? Math.round((grossProfit / grossLoss) * 100) / 100 : 0,
      expectancy: Math.round((avgReturn * baseBalance) * 100) / 100,
      avgWin: wins > 0 ? Math.round((grossProfit / wins) * 100) / 100 : 0,
      avgLoss: losses > 0 ? Math.round((grossLoss / losses) * 100) / 100 : 0,
      avgWinLossRatio: losses > 0 && wins > 0 ? Math.round(((grossProfit / wins) / (grossLoss / losses)) * 100) / 100 : 0,
      avgHoldTime: 0, // Not stored in DB schema
      totalTrades: trades.length,
      winningTrades: wins,
      losingTrades: losses,
      bestTrade: winningPnls.length > 0 ? Math.round(Math.max(...winningPnls) * 100) / 100 : 0,
      worstTrade: losingPnls.length > 0 ? Math.round(Math.min(...losingPnls) * 100) / 100 : 0,
      recoveryFactor: maxDD > 0 ? Math.round((totalReturn / baseBalance / (maxDD / 100)) * 100) / 100 : 0,
      ulcerIndex: Math.round(Math.sqrt(ulcerSum / trades.length) * 100) / 100,
      maxConsecutiveLosses: maxConsecLosses,
      maxConsecutiveWins: maxConsecWins,
      avgRR: 0, // Not computed from DB schema
      currentStreak,
      equityCurve: equityCurve.slice(-60),
      dailyPnlData,
      weeklyReturns,
    };

    cache.set(cacheKey, { data: result, ts: Date.now() });
    return NextResponse.json(result);
  } catch (error) {
    console.error('[performance]', error);
    return NextResponse.json({ error: 'Performance calculation failed' }, { status: 500 });
  }
}
