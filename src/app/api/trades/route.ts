import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// GET /api/trades - Get all trades
export async function GET() {
  try {
    const trades = await db.trade.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(trades);
  } catch (error) {
    console.error('Error loading trades:', error);
    return NextResponse.json({ error: 'Failed to load trades' }, { status: 500 });
  }
}

// POST /api/trades - Create a new trade
export async function POST(request: Request) {
  try {
    const data = await request.json();

    const trade = await db.trade.create({
      data: {
        profileId: data.profileId || 'default',
        setupId: data.setupId || null,
        asset: data.asset || '',
        direction: data.direction || 'long',
        plannedEntry: data.plannedEntry || data.entryPrice || 0,
        actualEntry: data.actualEntry || data.entryPrice || 0,
        exitPrice: data.exitPrice || 0,
        stopLoss: data.stopLoss || 0,
        takeProfit: data.takeProfit || 0,
        positionSizeUSD: data.positionSizeUSD || 0,
        leverage: data.leverage || 1,
        pnl: data.pnl || 0,
        pnlPercent: data.pnlPercent || 0,
        reason: data.reason || '',
        whatHappened: data.whatHappened || '',
        mistakes: data.mistakes || '',
        emotion: data.emotion || '',
        strategyUsed: data.strategyUsed || '',
        lessonsLearned: data.lessonsLearned || '',
        status: data.status || 'open',
        enteredAt: data.enteredAt ? new Date(data.enteredAt) : new Date(),
        closedAt: data.closedAt ? new Date(data.closedAt) : null,
      },
    });

    // Update current balance if trade is closed
    if (data.status === 'closed_won' || data.status === 'closed_lost') {
      const profile = await db.tradingProfile.findFirst();
      if (profile && data.pnl) {
        await db.tradingProfile.update({
          where: { id: profile.id },
          data: {
            currentBalance: Math.max(0, profile.currentBalance + data.pnl),
          },
        });
      }
    }

    return NextResponse.json(trade);
  } catch (error) {
    console.error('Error creating trade:', error);
    return NextResponse.json({ error: 'Failed to create trade' }, { status: 500 });
  }
}
