import { NextResponse } from 'next/server';
import ZAI from 'z-ai-web-dev-sdk';

// POST /api/analysis - Generate daily market analysis using LLM + web search
export async function POST(request: Request) {
  try {
    const { profile } = await request.json();
    const preferredCoins = profile?.preferredCoins || '["BTC","ETH","SOL"]';
    const coins = typeof preferredCoins === 'string' ? JSON.parse(preferredCoins) : preferredCoins;
    const coinList = Array.isArray(coins) ? coins.join(', ') : 'BTC, ETH, SOL';

    // Get market data via web search
    let marketContext = '';
    try {
      const zai = await ZAI.create();
      const searchResults = await zai.functions.invoke('web_search', {
        query: `crypto market analysis today ${coinList} price trend ${new Date().toISOString().split('T')[0]}`,
        num: 5,
      });
      marketContext = searchResults
        .slice(0, 3)
        .map((r: { name: string; snippet: string }) => `${r.name}: ${r.snippet}`)
        .join('\n');
    } catch {
      marketContext = 'Market data temporarily unavailable';
    }

    // Generate analysis using LLM
    const zai = await ZAI.create();
    const systemPrompt = `You are an expert crypto trading analyst specializing in Smart Money Concepts (SMC) and Inner Circle Trader (ICT) methodology. You analyze markets using institutional concepts like order blocks, fair value gaps, liquidity sweeps, and market structure shifts.

You MUST respond with valid JSON only. No markdown, no code blocks, just raw JSON.

Respond with this exact structure:
{
  "marketTrend": "bullish" | "bearish" | "neutral" | "choppy",
  "sentimentScore": number (-100 to 100),
  "majorNews": "string - 2-3 sentence summary of key market news",
  "riskLevel": "low" | "medium" | "high" | "extreme",
  "marketStructure": "string - 2-3 sentences about current market structure using SMC concepts",
  "keyLevels": [
    { "type": "Support" | "Resistance", "price": number, "note": "description" }
  ],
  "tradingApproach": "aggressive" | "moderate" | "cautious" | "wait",
  "approachReason": "string - why this approach",
  "briefing": "string - 4-5 sentence daily briefing for the trader",
  "ictInsight": "string - ICT-specific insight about current killzones or institutional activity",
  "smcInsight": "string - SMC-specific insight about order blocks or structure"
}`;

    const completion = await zai.chat.completions.create({
      messages: [
        { role: 'assistant', content: systemPrompt },
        {
          role: 'user',
          content: `Generate today's market analysis for a crypto futures trader watching: ${coinList}. 

Current market context from news:
${marketContext}

The trader's style: ${profile?.tradingStyle || 'day_trading'}
Experience level: ${profile?.experienceLevel || 'intermediate'}
Risk tolerance: ${profile?.riskPerTrade || 2}% per trade

Provide a complete daily analysis with SMC/ICT methodology focus.`,
        },
      ],
      thinking: { type: 'disabled' },
    });

    let analysis;
    const responseText = completion.choices[0]?.message?.content || '';

    try {
      // Try to extract JSON from the response
      const jsonMatch = responseText.match(/\{[\s\S]*\}/);
      analysis = jsonMatch ? JSON.parse(jsonMatch[0]) : null;
      
      // Normalize keyLevels if returned as object with support/resistance arrays
      if (analysis?.keyLevels && !Array.isArray(analysis.keyLevels)) {
        const levels = analysis.keyLevels;
        const flat: { type: string; price: number; note: string }[] = [];
        if (Array.isArray(levels.resistance)) {
          levels.resistance.forEach((p: number, i: number) => flat.push({ type: 'Resistance', price: p, note: `Resistance level ${i + 1}` }));
        }
        if (Array.isArray(levels.support)) {
          levels.support.forEach((p: number, i: number) => flat.push({ type: 'Support', price: p, note: `Support level ${i + 1}` }));
        }
        if (Array.isArray(levels.liquidityZones)) {
          levels.liquidityZones.forEach((z: string) => flat.push({ type: 'Liquidity', price: 0, note: z }));
        }
        analysis.keyLevels = flat;
      }
      
      // Ensure sentiment field exists
      if (analysis && !analysis.sentiment) {
        const trend = analysis.marketTrend || 'neutral';
        analysis.sentiment = trend.charAt(0).toUpperCase() + trend.slice(1);
      }
    } catch {
      analysis = null;
    }

    if (!analysis) {
      // Fallback analysis
      analysis = {
        marketTrend: 'neutral',
        sentimentScore: 0,
        sentiment: 'Neutral',
        majorNews: marketContext || 'No major news available. Check economic calendar for upcoming events.',
        riskLevel: 'medium',
        marketStructure: 'Market is currently in a consolidation phase. Wait for clear break of structure before taking positions.',
        keyLevels: [
          { type: 'Resistance', price: 68000, note: 'Weekly resistance zone' },
          { type: 'Resistance', price: 66000, note: 'Intraday resistance' },
          { type: 'Support', price: 62000, note: 'Daily demand zone' },
          { type: 'Support', price: 60000, note: 'Major support level' },
        ],
        tradingApproach: 'cautious',
        approachReason: 'No clear directional bias established. Reduced position sizes recommended.',
        briefing: 'Markets are showing mixed signals today. Focus on patience and wait for high-probability setups aligned with the higher timeframe trend. London and NY session overlap may provide the best opportunities.',
        ictInsight: 'London open (08:00 UTC) and NY open (13:00 UTC) are the primary killzones to watch. Look for Judas swing and liquidity grabs during these sessions.',
        smcInsight: 'Monitor for Break of Structure (BOS) on the 1H chart. A Fair Value Gap fill below current price could provide an entry opportunity.',
      };
    }

    return NextResponse.json(analysis);
  } catch (error) {
    console.error('Analysis generation error:', error);
    return NextResponse.json(
      {
        marketTrend: 'neutral',
        sentimentScore: 0,
        sentiment: 'Neutral',
        majorNews: 'Analysis generation failed. Using conservative approach.',
        riskLevel: 'medium',
        marketStructure: 'Unable to determine market structure. Exercise caution.',
        keyLevels: [
          { type: 'Support', price: 60000, note: 'Default support' },
          { type: 'Resistance', price: 68000, note: 'Default resistance' },
        ],
        tradingApproach: 'wait',
        approachReason: 'Analysis unavailable. Do not trade until analysis is generated.',
        briefing: 'Market analysis is temporarily unavailable. Please try again in a few minutes. Do not take trades without proper analysis.',
        ictInsight: 'Wait for proper ICT analysis before trading.',
        smcInsight: 'Wait for proper SMC analysis before trading.',
      },
      { status: 200 }
    );
  }
}
