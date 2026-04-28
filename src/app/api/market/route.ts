import { NextResponse } from 'next/server';

// GET /api/market - Get market data for tracked coins
export async function GET() {
  try {
    // Use CoinGecko free API for market data
    const response = await fetch(
      'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,ripple,cardano,dogecoin,polkadot,chainlink,avalanche-2,polygon&order=market_cap_desc&sparkline=false&price_change_percentage=24h',
      { next: { revalidate: 30 } }
    );

    if (!response.ok) {
      // Fallback mock data
      return NextResponse.json(getMockMarketData());
    }

    const data = await response.json();

    const marketData = data.map((coin: any) => ({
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
    return NextResponse.json(getMockMarketData());
  }
}

function getMockMarketData() {
  return [
    {
      symbol: 'BTC',
      name: 'Bitcoin',
      price: 67432.18,
      change24h: 2.34,
      volume24h: 28500000000,
      high24h: 68100.0,
      low24h: 65800.0,
      marketCap: 1320000000000,
    },
    {
      symbol: 'ETH',
      name: 'Ethereum',
      price: 3521.45,
      change24h: -1.23,
      volume24h: 15200000000,
      high24h: 3600.0,
      low24h: 3480.0,
      marketCap: 423000000000,
    },
    {
      symbol: 'SOL',
      name: 'Solana',
      price: 178.92,
      change24h: 4.56,
      volume24h: 3800000000,
      high24h: 182.0,
      low24h: 171.0,
      marketCap: 79000000000,
    },
    {
      symbol: 'XRP',
      name: 'XRP',
      price: 0.6234,
      change24h: -0.87,
      volume24h: 1200000000,
      high24h: 0.635,
      low24h: 0.615,
      marketCap: 34000000000,
    },
    {
      symbol: 'DOGE',
      name: 'Dogecoin',
      price: 0.1623,
      change24h: 1.45,
      volume24h: 890000000,
      high24h: 0.167,
      low24h: 0.158,
      marketCap: 23000000000,
    },
    {
      symbol: 'ADA',
      name: 'Cardano',
      price: 0.4521,
      change24h: -2.1,
      volume24h: 560000000,
      high24h: 0.468,
      low24h: 0.445,
      marketCap: 16000000000,
    },
    {
      symbol: 'DOT',
      name: 'Polkadot',
      price: 7.23,
      change24h: 3.21,
      volume24h: 320000000,
      high24h: 7.35,
      low24h: 6.98,
      marketCap: 9800000000,
    },
    {
      symbol: 'LINK',
      name: 'Chainlink',
      price: 14.56,
      change24h: 0.89,
      volume24h: 780000000,
      high24h: 14.82,
      low24h: 14.20,
      marketCap: 8500000000,
    },
  ];
}
