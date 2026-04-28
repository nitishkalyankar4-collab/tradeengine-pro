// Real market data from Binance public API (no API key needed)

export interface BinanceKline {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// Fetch real candlestick/kline data from Binance
export async function fetchBinanceKlines(
  symbol: string,  // e.g. 'BTCUSDT'
  interval: string, // e.g. '15m', '1h', '4h', '1d'
  limit: number = 200
): Promise<BinanceKline[]> {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Binance klines error: ${res.status}`);
  const data = await res.json();
  return data.map((k: (string | number)[]) => ({
    time: k[0] as number,
    open: parseFloat(k[1] as string),
    high: parseFloat(k[2] as string),
    low: parseFloat(k[3] as string),
    close: parseFloat(k[4] as string),
    volume: parseFloat(k[5] as string),
  }));
}

// Fetch real order book from Binance
export async function fetchBinanceOrderBook(
  symbol: string,
  limit: number = 15
): Promise<{ bids: { price: number; amount: number; total: number }[]; asks: { price: number; amount: number; total: number }[] }> {
  const url = `https://api.binance.com/api/v3/depth?symbol=${symbol}&limit=${limit}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Binance orderbook error: ${res.status}`);
  const data = await res.json();
  
  let bidTotal = 0;
  const bids = (data.bids || []).slice(0, limit).map((b: string[]) => {
    const price = parseFloat(b[0]);
    const amount = parseFloat(b[1]);
    bidTotal += amount;
    return { price, amount, total: Math.round(bidTotal * 10000) / 10000 };
  });
  
  let askTotal = 0;
  const asks = (data.asks || []).slice(0, limit).map((a: string[]) => {
    const price = parseFloat(a[0]);
    const amount = parseFloat(a[1]);
    askTotal += amount;
    return { price, amount, total: Math.round(askTotal * 10000) / 10000 };
  });
  
  return { bids, asks };
}
