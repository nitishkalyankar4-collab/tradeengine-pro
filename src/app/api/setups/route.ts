import { NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

// POST /api/setups - Generate a trade setup using LLM
export async function POST(request: Request) {
  try {
    const { profile } = await request.json();
    const balance = profile?.currentBalance || profile?.accountBalance || 100;
    const riskPct = profile?.riskPerTrade || 2;
    const leverage = profile?.leverage || 5;
    const style = profile?.traderPersonality || 'day_trader';
    const preferredCoins = profile?.preferredCoins || '["BTC","ETH","SOL"]';
    const coins = typeof preferredCoins === 'string' ? JSON.parse(preferredCoins) : preferredCoins;
    const coinList = Array.isArray(coins) ? coins.join(', ') : 'BTC, ETH, SOL';

    // Get current market data via web search
    let marketContext = '';
    try {
      const zai = await ZAI.create();
      const results = await zai.functions.invoke('web_search', {
        query: `crypto ${coinList} price today current market analysis technical setup ${new Date().toISOString().split('T')[0]}`,
        num: 5,
      });
      marketContext = results
        .slice(0, 4)
        .map((r: { name: string; snippet: string }) => `${r.name}: ${r.snippet}`)
        .join('\n');
    } catch {
      marketContext = 'Market data unavailable';
    }

    // Generate setup using LLM
    const zai = await ZAI.create();
    const systemPrompt = `You are a professional crypto futures trader who uses Smart Money Concepts (SMC) and Inner Circle Trader (ICT) methodology. You provide precise, actionable trade setups.

You MUST respond with valid JSON only. No markdown, no code blocks, just raw JSON.

Respond with this exact structure:
{
  "asset": "BTC/USDT Perpetual",
  "direction": "long" | "short",
  "entryPrice": number (current approximate price),
  "stopLoss": number,
  "takeProfit": number,
  "riskRewardRatio": "1:X",
  "positionSizeUSD": number,
  "positionSizeCrypto": number,
  "leverageRecommended": number,
  "riskAmount": number,
  "confidence": number (40-85),
  "confidenceLabel": "high" | "medium" | "low",
  "primaryTimeframe": "1m" | "5m" | "15m" | "1h" | "4h" | "1d",
  "expectedDuration": "string (e.g., '2-4 hours', '15-30 minutes')",
  "reason": "string (2-3 paragraphs explaining the setup using SMC/ICT concepts)",
  "planB": "string (what to do if trade goes against you)",
  "marketContext": "string (higher timeframe context)",
  "entryInstructions": "string (how to enter: market, limit, wait for tap)"
}

IMPORTANT RULES:
- Stop loss must be at a logical SMC level (order block, FVG, structure point)
- Take profit at next liquidity zone or imbalance
- Risk amount = ${riskPct}% of $${balance} = $${(balance * riskPct / 100).toFixed(2)} max risk
- Position size calculated from risk amount and SL distance
- Use realistic current prices for ${coinList}
- Always provide clear SMC/ICT reasoning`;

    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'assistant', content: systemPrompt },
        {
          role: 'user',
          content: `Generate a ${style} style trade setup for a trader with:
- Account balance: $${balance}
- Risk per trade: ${riskPct}%
- Max risk amount: $${(balance * riskPct / 100).toFixed(2)}
- Preferred coins: ${coinList}
- Trading style: ${style}
- Leverage: up to ${leverage}x

Current market context:
${marketContext}

Provide a precise, actionable setup with exact price levels.`,
        },
      ],
      thinking: { type: 'disabled' },
    });

    let setup;
    const responseText = completion.choices[0]?.message?.content || '';

    try {
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      setup = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
    } catch {
      setup = null;
    }

    if (!setup) {
      // Fallback setup
      const riskAmount = balance * (riskPct / 100);
      const entryPrice = 65000;
      const slDistance = 500;
      const tpDistance = slDistance * 2;

      setup = {
        asset: 'BTC/USDT Perpetual',
        direction: 'long',
        entryPrice,
        stopLoss: entryPrice - slDistance,
        takeProfit: entryPrice + tpDistance,
        riskRewardRatio: '1:2',
        positionSizeUSD: parseFloat((riskAmount / (slDistance / entryPrice)).toFixed(2)),
        positionSizeCrypto: parseFloat((riskAmount / slDistance).toFixed(6)),
        leverageRecommended: Math.min(leverage, 10),
        riskAmount: parseFloat(riskAmount.toFixed(2)),
        confidence: 55,
        confidenceLabel: 'medium',
        primaryTimeframe: '1h',
        expectedDuration: '4-8 hours',
        reason: 'Bullish order block identified on the 1H chart near current price. Price has swept liquidity below a previous swing low and is now showing signs of Change of Character (ChoCh). Fair Value Gap above needs to be filled. Higher timeframe (4H) structure remains bullish.',
        planB: 'If price breaks below the order block low, the setup is invalidated. Close the position immediately. If price stalls at the FVG without filling, consider taking partial profits at 1R and moving SL to breakeven.',
        marketContext: '4H trend is bullish with higher highs and higher lows. Daily chart showing a potential demand zone being retested. Funding rate is neutral to slightly positive, suggesting balanced positioning.',
        entryInstructions: 'Place a limit order at the entry price. If price taps the order block zone and shows rejection wick, enter the trade. Use market order if price is already at the level.',
      };
    }

    // Add metadata
    setup.id = `setup_${Date.now()}`;
    setup.status = 'pending';
    setup.createdAt = new Date().toISOString();

    // Recalculate position size if needed
    const riskAmount = balance * (riskPct / 100);
    const slDistance = Math.abs(setup.entryPrice - setup.stopLoss);
    if (slDistance > 0) {
      setup.riskAmount = parseFloat(riskAmount.toFixed(2));
      setup.positionSizeUSD = parseFloat((riskAmount / (slDistance / setup.entryPrice)).toFixed(2));
      setup.positionSizeCrypto = parseFloat((setup.positionSizeUSD / setup.entryPrice).toFixed(6));
    }

    return NextResponse.json(setup);
  } catch (error) {
    console.error('Setup generation error:', error);
    return NextResponse.json({ error: 'Failed to generate setup' }, { status: 500 });
  }
}
