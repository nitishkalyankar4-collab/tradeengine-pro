import { NextResponse } from 'next/server';

let seed = 123;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

const cache = new Map<string, { data: unknown; ts: number }>();

export async function GET() {
  try {
    const cacheKey = 'performance';
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - (cached as { ts: number }).ts < 55000) return NextResponse.json(cached.data);

    seed = 123; // Deterministic
    const baseBalance = 10000;
    const trades: { pnl: number; date: string }[] = [];
    const now = Date.now();
    for (let i = 0; i < 150; i++) {
      const isWin = seededRandom() > 0.44;
      trades.push({
        pnl: isWin ? 50 + seededRandom() * 300 : -(30 + seededRandom() * 150),
        date: new Date(now - (150 - i) * 86400000).toISOString(),
      });
    }

    // Single pass equity curve + metrics
    const equityCurve: { date: string; balance: number; pnl: number }[] = [];
    let balance = baseBalance, peak = baseBalance, maxDD = 0;
    let ulcerSum = 0, ulcerPeak = baseBalance;
    let maxConsecLosses = 0, maxConsecWins = 0, curL = 0, curW = 0, currentStreak = 0;
    let wins = 0, losses = 0, grossProfit = 0, grossLoss = 0;

    for (const trade of trades) {
      balance += trade.pnl;
      equityCurve.push({ date: trade.date.split('T')[0], balance: Math.round(balance * 100) / 100, pnl: Math.round(trade.pnl * 100) / 100 });
      if (balance > peak) peak = balance;
      const dd = ((peak - balance) / peak) * 100;
      if (dd > maxDD) maxDD = dd;
      if (balance > ulcerPeak) ulcerPeak = balance;
      ulcerSum += ((ulcerPeak - balance) / ulcerPeak * 100) ** 2;

      if (trade.pnl > 0) { wins++; curL = 0; curW++; maxConsecWins = Math.max(maxConsecWins, curW); grossProfit += trade.pnl; currentStreak = currentStreak > 0 ? currentStreak + 1 : 1; }
      else if (trade.pnl < 0) { losses++; curW = 0; curL++; maxConsecLosses = Math.max(maxConsecLosses, curL); grossLoss += Math.abs(trade.pnl); currentStreak = currentStreak < 0 ? currentStreak - 1 : -1; }
    }

    const totalReturn = balance - baseBalance;
    const returns = trades.map(t => t.pnl / baseBalance);
    const avgReturn = returns.reduce((s, r) => s + r, 0) / returns.length;
    const stdDev = Math.sqrt(returns.reduce((s, r) => s + (r - avgReturn) ** 2, 0) / returns.length);
    const sharpeRatio = stdDev > 0 ? (avgReturn / stdDev) * Math.sqrt(252) : 0;
    const downsideDev = Math.sqrt(returns.filter(r => r < 0).reduce((s, r) => s + r * r, 0) / (returns.filter(r => r < 0).length || 1));
    const sortinoRatio = downsideDev > 0 ? (avgReturn / downsideDev) * Math.sqrt(252) : 0;
    const months = 150 / 30;
    const years = months / 12;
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
      avgHoldTime: 180,
      totalTrades: trades.length,
      winningTrades: wins,
      losingTrades: losses,
      bestTrade: wins > 0 ? Math.round(Math.max(...trades.filter(t => t.pnl > 0).map(t => t.pnl)) * 100) / 100 : 0,
      worstTrade: losses > 0 ? Math.round(Math.min(...trades.filter(t => t.pnl < 0).map(t => t.pnl)) * 100) / 100 : 0,
      recoveryFactor: maxDD > 0 ? Math.round((totalReturn / baseBalance / (maxDD / 100)) * 100) / 100 : 0,
      ulcerIndex: Math.round(Math.sqrt(ulcerSum / trades.length) * 100) / 100,
      maxConsecutiveLosses: maxConsecLosses,
      maxConsecutiveWins: maxConsecWins,
      avgRR: 2.3,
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
