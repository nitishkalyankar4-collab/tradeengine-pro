import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

// PUT /api/trades/[id] - Update a trade
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const data = await request.json();

    // Calculate P&L if trade is being closed
    let pnl = data.pnl || 0;
    let pnlPercent = data.pnlPercent || 0;

    if (data.status === 'closed_won' || data.status === 'closed_lost') {
      const existingTrade = await db.trade.findUnique({ where: { id } });
      if (existingTrade) {
        const entryPrice = existingTrade.actualEntry || existingTrade.plannedEntry;
        const exitPrice = data.exitPrice || 0;
        const direction = existingTrade.direction;

        if (exitPrice > 0 && entryPrice > 0) {
          if (direction === 'long') {
            pnl = ((exitPrice - entryPrice) / entryPrice) * existingTrade.positionSizeUSD;
          } else {
            pnl = ((entryPrice - exitPrice) / entryPrice) * existingTrade.positionSizeUSD;
          }
          pnlPercent = (pnl / existingTrade.positionSizeUSD) * 100;
        }

        data.pnl = pnl;
        data.pnlPercent = pnlPercent;
        data.status = pnl >= 0 ? 'closed_won' : 'closed_lost';
      }
    }

    const trade = await db.trade.update({
      where: { id },
      data: {
        ...data,
        pnl: data.pnl ?? undefined,
        pnlPercent: data.pnlPercent ?? undefined,
        actualEntry: data.actualEntry ?? undefined,
        exitPrice: data.exitPrice ?? undefined,
        status: data.status ?? undefined,
        closedAt: data.status === 'closed_won' || data.status === 'closed_lost' ? new Date() : undefined,
        whatHappened: data.whatHappened ?? undefined,
        mistakes: data.mistakes ?? undefined,
        emotion: data.emotion ?? undefined,
        lessonsLearned: data.lessonsLearned ?? undefined,
        updatedAt: new Date(),
      },
    });

    // Update current balance
    if (data.status === 'closed_won' || data.status === 'closed_lost') {
      const profile = await db.tradingProfile.findFirst();
      if (profile && pnl) {
        await db.tradingProfile.update({
          where: { id: profile.id },
          data: {
            currentBalance: Math.max(0, profile.currentBalance + pnl),
          },
        });
      }
    }

    return NextResponse.json(trade);
  } catch (error) {
    console.error('Error updating trade:', error);
    return NextResponse.json({ error: 'Failed to update trade' }, { status: 500 });
  }
}
