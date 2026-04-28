import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/plan - Generate a trading plan
export async function POST(request: Request) {
  try {
    const { profile } = await request.json();

    if (!profile) {
      return NextResponse.json({ error: 'Profile required' }, { status: 400 });
    }

    const { accountBalance, targetBalance, timelineDays, riskPerTrade, tradesPerDay, leverage } = profile;

    const balance = accountBalance || 100;
    const target = targetBalance || 500;
    const days = timelineDays || 30;
    const riskPct = riskPerTrade || 2;
    const tradesDay = tradesPerDay || 3;

    // Calculate plan metrics
    const requiredReturn = target - balance;
    const requiredReturnPct = (requiredReturn / balance) * 100;
    const tradingDays = Math.ceil(days * 0.7); // ~70% of days are tradable
    const totalTrades = tradingDays * tradesDay;
    const avgProfitNeeded = totalTrades > 0 ? requiredReturn / totalTrades : 0;
    const avgProfitPct = balance > 0 ? (avgProfitNeeded / balance) * 100 : 0;

    // Risk-based calculations
    const riskPerTradeUSD = balance * (riskPct / 100);
    const dailyRiskLimit = riskPerTradeUSD * tradesDay;
    const weeklyRiskLimit = dailyRiskLimit * 5;
    const maxConsecutiveLosses = Math.ceil(balance * 0.2 / riskPerTradeUSD); // Stop at 20% drawdown

    // Required win rate with 1:2 RR
    const rr = 1.5; // expected risk/reward ratio
    const requiredWinRate = Math.max(35, Math.min(70, (1 / (1 + rr)) * 100 + 10));

    // Daily and weekly targets
    const dailyTarget = balance * 0.02; // 2% daily target
    const weeklyTarget = dailyTarget * 5;

    // Build risk rules
    const riskRules = {
      maxRiskPerTrade: `${riskPct}% of account ($${riskPerTradeUSD.toFixed(2)})`,
      maxDailyLoss: `${(riskPct * tradesDay).toFixed(1)}% ($${dailyRiskLimit.toFixed(2)})`,
      maxWeeklyLoss: `${(riskPct * tradesDay * 5).toFixed(1)}% ($${weeklyRiskLimit.toFixed(2)})`,
      maxConsecutiveLosses: `${maxConsecutiveLosses} losses before stopping`,
      positionSizeFormula: `(Account × ${riskPct}%) ÷ (Entry - Stop Loss)`,
      maxDrawdownLimit: '20% - Stop trading and re-evaluate',
      recoveryRule: 'After 3 consecutive losses, reduce position size by 50%',
      revengeTradingRule: 'NEVER enter a trade out of frustration or to recover losses',
      newsRule: 'Avoid trading 30 minutes before and after major economic events',
      leverageRule: `Max leverage: ${leverage}x - Adjust if drawdown exceeds 10%`,
    };

    // Trading schedule
    const tradingSchedule = {
      session1: 'London Open (08:00-12:00 UTC) - High liquidity',
      session2: 'New York Open (13:00-17:00 UTC) - Highest volatility',
      avoidSession: 'Asian session low liquidity (unless specific setup)',
      weekendRule: 'No trading on weekends',
      newsTimes: 'Check economic calendar before each session',
    };

    // Conditions to avoid
    const avoidConditions = {
      choppyMarket: 'Range-bound market with no clear structure',
      lowVolume: 'Volume below 20-period average',
      spreadWidening: 'Bid-ask spread wider than normal',
      newsEvents: '30 min before/after Fed, CPI, NFP announcements',
      emotionalState: 'Trading while angry, frustrated, or euphoric',
      consecutiveLosses: 'More than 3 losses in a row',
      overleveraged: 'Using more than planned leverage',
      noClearSetup: 'Trading without a clear SMC/ICT setup',
    };

    // Save plan to DB
    const dbProfile = await db.tradingProfile.findFirst();
    if (dbProfile) {
      await db.tradingPlan.upsert({
        where: { profileId: dbProfile.id },
        create: {
          profileId: dbProfile.id,
          expectedTrades: totalTrades,
          avgProfitPerTrade: avgProfitNeeded,
          maxAcceptableLosses: maxConsecutiveLosses,
          requiredWinRate: Math.round(requiredWinRate * 10) / 10,
          dailyTarget,
          weeklyTarget,
          riskRules: JSON.stringify(riskRules),
          tradingSchedule: JSON.stringify(tradingSchedule),
          avoidConditions: JSON.stringify(avoidConditions),
        },
        update: {
          expectedTrades: totalTrades,
          avgProfitPerTrade: avgProfitNeeded,
          maxAcceptableLosses: maxConsecutiveLosses,
          requiredWinRate: Math.round(requiredWinRate * 10) / 10,
          dailyTarget,
          weeklyTarget,
          riskRules: JSON.stringify(riskRules),
          tradingSchedule: JSON.stringify(tradingSchedule),
          avoidConditions: JSON.stringify(avoidConditions),
        },
      });
    }

    return NextResponse.json({
      expectedTrades: totalTrades,
      avgProfitPerTrade: parseFloat(avgProfitNeeded.toFixed(2)),
      avgProfitPct: parseFloat(avgProfitPct.toFixed(3)),
      maxAcceptableLosses: maxConsecutiveLosses,
      requiredWinRate: parseFloat(requiredWinRate.toFixed(1)),
      dailyTarget: parseFloat(dailyTarget.toFixed(2)),
      weeklyTarget: parseFloat(weeklyTarget.toFixed(2)),
      riskPerTradeUSD: parseFloat(riskPerTradeUSD.toFixed(2)),
      riskRules: JSON.stringify(riskRules),
      tradingSchedule: JSON.stringify(tradingSchedule),
      avoidConditions: JSON.stringify(avoidConditions),
      summary: `To reach $${target} from $${balance} in ${days} days, you need approximately ${totalTrades} trades with an average profit of $${avgProfitNeeded.toFixed(2)} per trade. At ${riskPct}% risk per trade, your max risk is $${riskPerTradeUSD.toFixed(2)} per trade. Required win rate: ${requiredWinRate.toFixed(1)}% with 1:${rr} risk/reward.`,
    });
  } catch (error) {
    console.error('Plan generation error:', error);
    return NextResponse.json({ error: 'Failed to generate plan' }, { status: 500 });
  }
}
