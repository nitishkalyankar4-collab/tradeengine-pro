import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/profile - Load profile
export async function GET() {
  try {
    let profile = await db.tradingProfile.findFirst();

    if (!profile) {
      return NextResponse.json({ message: 'No profile found' }, { status: 404 });
    }

    const plan = await db.tradingPlan.findUnique({
      where: { profileId: profile.id },
    });

    return NextResponse.json({
      ...profile,
      dbId: profile.id,
      plan: plan ? {
        expectedTrades: plan.expectedTrades,
        avgProfitPerTrade: plan.avgProfitPerTrade,
        requiredWinRate: plan.requiredWinRate,
        dailyTarget: plan.dailyTarget,
        weeklyTarget: plan.weeklyTarget,
      } : null,
    });
  } catch (error) {
    console.error('Error loading profile:', error);
    return NextResponse.json({ error: 'Failed to load profile' }, { status: 500 });
  }
}

// POST /api/profile - Create or update profile
export async function POST(request: Request) {
  try {
    const data = await request.json();

    let profile = await db.tradingProfile.findFirst();

    if (profile) {
      profile = await db.tradingProfile.update({
        where: { id: profile.id },
        data: {
          accountBalance: data.accountBalance ?? profile.accountBalance,
          targetBalance: data.targetBalance ?? profile.targetBalance,
          timelineDays: data.timelineDays ?? profile.timelineDays,
          riskPerTrade: data.riskPerTrade ?? profile.riskPerTrade,
          maxTotalLoss: data.maxTotalLoss ?? profile.maxTotalLoss,
          tradesPerDay: data.tradesPerDay ?? profile.tradesPerDay,
          tradingStyle: data.tradingStyle ?? profile.tradingStyle,
          experienceLevel: data.experienceLevel ?? profile.experienceLevel,
          exchange: data.exchange ?? profile.exchange,
          leverage: data.leverage ?? profile.leverage,
          emotionalTolerance: data.emotionalTolerance ?? profile.emotionalTolerance,
          tradingHours: typeof data.tradingHours === 'string' ? data.tradingHours : JSON.stringify(data.tradingHours || {}),
          traderPersonality: data.traderPersonality ?? profile.traderPersonality,
          preferredCoins: typeof data.preferredCoins === 'string' ? data.preferredCoins : JSON.stringify(data.preferredCoins || []),
          onboardingComplete: data.onboardingComplete ?? profile.onboardingComplete,
          currentBalance: data.currentBalance ?? profile.currentBalance,
        },
      });
    } else {
      profile = await db.tradingProfile.create({
        data: {
          accountBalance: data.accountBalance || 100,
          targetBalance: data.targetBalance || 500,
          timelineDays: data.timelineDays || 30,
          riskPerTrade: data.riskPerTrade || 2,
          maxTotalLoss: data.maxTotalLoss || 20,
          tradesPerDay: data.tradesPerDay || 3,
          tradingStyle: data.tradingStyle || 'day_trading',
          experienceLevel: data.experienceLevel || 'beginner',
          exchange: data.exchange || 'binance',
          leverage: data.leverage || 5,
          emotionalTolerance: data.emotionalTolerance || 'medium',
          tradingHours: typeof data.tradingHours === 'string' ? data.tradingHours : '{}',
          traderPersonality: data.traderPersonality || 'day_trader',
          preferredCoins: typeof data.preferredCoins === 'string' ? data.preferredCoins : '[]',
          onboardingComplete: data.onboardingComplete ?? false,
          currentBalance: data.currentBalance || data.accountBalance || 100,
        },
      });
    }

    return NextResponse.json({
      ...profile,
      dbId: profile.id,
    });
  } catch (error) {
    console.error('Error saving profile:', error);
    return NextResponse.json({ error: 'Failed to save profile' }, { status: 500 });
  }
}
