import { NextResponse } from 'next/server';

// GET /api/market - Get market data for tracked coins from CoinGecko
export async function GET() {
  try {
    const response = await fetch(
      'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,ripple,cardano,dogecoin,polkadot,chainlink,avalanche-2,polygon&order=market_cap_desc&sparkline=false&price_change_percentage=24h',
      { next: { revalidate: 30 } }
    );

    if (!response.ok) {
      return NextResponse.json([], { status: 502 });
    }

    const data = await response.json();

    const marketData = data.map((coin: { symbol: string; name: string; current_price: number; price_change_percentage_24h: number | null; total_volume: number; high_24h: number; low_24h: number; market_cap: number; image: string }) => ({
      symbol: coin.symbol.toUpperCase(),
      name: coin.name,
      price: coin.current_price,
      change24h: coin.price_change_percentage_24h || 0,
      volume24h: coin.total_volume || 0,
      high24h: coin.high_24h || 0,
      low24h: coin.low_24h || 0,
      marketCap: coin.market_cap || 0,
      image: coin.image,
    }));

    return NextResponse.json(marketData);
  } catch (error) {
    console.error('Market data error:', error);
    return NextResponse.json([], { status: 502 });
  }
}
