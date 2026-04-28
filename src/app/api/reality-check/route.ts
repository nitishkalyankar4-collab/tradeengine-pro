import { NextResponse } from 'next/server';

// POST /api/reality-check - Assess if trading goal is realistic
export async function POST(request: Request) {
  try {
    const { balance, target, days } = await request.json();

    if (!balance || !target || !days) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const requiredReturn = ((target - balance) / balance) * 100;
    const dailyRequired = Math.pow(target / balance, 1 / days) - 1;
    const dailyRequiredPercent = dailyRequired * 100;
    const weeklyRequiredPercent = dailyRequiredPercent * 7;
    const monthlyRequiredPercent = dailyRequiredPercent * 30;

    // Assessment logic
    let assessment: string;
    let level: string;
    let color: string;
    let suggestedTarget: number | null = null;
    let description: string;

    if (days <= 7 && requiredReturn > 50) {
      assessment = 'extremely_risky';
      level = 'Extremely Risky / Gambling';
      color = 'red';
      description = `Growing $${balance} to $${target} in ${days} days requires a ${requiredReturn.toFixed(1)}% total return (${dailyRequiredPercent.toFixed(2)}% daily). This is gambling territory. Professional traders rarely achieve these returns consistently.`;
      suggestedTarget = balance * 1.1; // 10% in a week
    } else if (days <= 30 && requiredReturn > 500) {
      assessment = 'extremely_risky';
      level = 'Extremely Risky';
      color = 'red';
      description = `A ${requiredReturn.toFixed(0)}% return in ${days} days is unrealistic for systematic trading. Even the best traders average 5-15% per month.`;
      suggestedTarget = balance * 1.3; // 30% monthly
    } else if (requiredReturn > 200) {
      assessment = 'high_risk';
      level = 'High Risk';
      color = 'orange';
      description = `A ${requiredReturn.toFixed(1)}% return in ${days} days is possible but requires aggressive risk-taking. You will likely face significant drawdowns.`;
      suggestedTarget = balance * (1 + requiredReturn / 300 * 0.5);
    } else if (requiredReturn > 50) {
      assessment = 'risky';
      level = 'Possible but Risky';
      color = 'amber';
      description = `A ${requiredReturn.toFixed(1)}% return in ${days} days is achievable with disciplined trading and good risk management, but not guaranteed.`;
      suggestedTarget = null;
    } else if (requiredReturn > 0) {
      assessment = 'realistic';
      level = 'Realistic & Safe';
      color = 'green';
      description = `A ${requiredReturn.toFixed(1)}% return in ${days} days is a reasonable target for a disciplined trader with proper risk management.`;
      suggestedTarget = null;
    } else {
      assessment = 'realistic';
      level = 'Conservative';
      color = 'green';
      description = `Your target is below your current balance. This is very conservative. Consider setting a more ambitious but still realistic goal.`;
      suggestedTarget = balance * 1.1;
    }

    // Calculate realistic metrics
    const realisticDailyReturn = 0.5; // 0.5% per day average for good traders
    const realisticMonthlyReturn = 10; // 10% per month
    const expectedTrades = Math.ceil(days * 3); // 3 trades per day average
    const requiredWinRate = 55; // minimum 55% win rate
    const avgRR = 1.5; // minimum 1:1.5 risk reward

    return NextResponse.json({
      assessment,
      level,
      color,
      description,
      suggestedTarget,
      requiredReturn: requiredReturn.toFixed(2),
      dailyRequired: dailyRequiredPercent.toFixed(3),
      weeklyRequired: weeklyRequiredPercent.toFixed(2),
      monthlyRequired: monthlyRequiredPercent.toFixed(2),
      realisticDailyReturn,
      realisticMonthlyReturn,
      expectedTrades,
      requiredWinRate,
      avgRR,
      riskBreakdown: {
        lowRisk: `Target $${(balance * 1.05).toFixed(0)} (${((balance * 1.05 - balance) / balance * 100).toFixed(1)}% return in ${days} days)`,
        mediumRisk: `Target $${(balance * 1.15).toFixed(0)} (${((balance * 1.15 - balance) / balance * 100).toFixed(1)}% return in ${days} days)`,
        highRisk: `Target $${(balance * 1.3).toFixed(0)} (${((balance * 1.3 - balance) / balance * 100).toFixed(1)}% return in ${days} days)`,
      },
    });
  } catch (error) {
    console.error('Reality check error:', error);
    return NextResponse.json({ error: 'Failed to assess goal' }, { status: 500 });
  }
}
