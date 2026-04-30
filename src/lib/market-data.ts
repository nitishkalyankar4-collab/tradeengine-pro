// Real market data from Binance public API (no API key needed)

export interface BinanceKline {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

const FETCH_TIMEOUT = 8000; // 8 second timeout for Binance API

async function fetchWithTimeout(url: string, timeout: number = FETCH_TIMEOUT): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new Error(`Binance API timeout after ${timeout}ms`);
    }
    throw err;
  }
}

// Fetch real candlestick/kline data from Binance
export async function fetchBinanceKlines(
  symbol: string,  // e.g. 'BTCUSDT'
  interval: string, // e.g. '15m', '1h', '4h', '1d'
  limit: number = 200
): Promise<BinanceKline[]> {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Binance klines error: ${res.status}`);
  const data = await res.json();
  if (!Array.isArray(data)) throw new Error('Binance returned invalid kline data');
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
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new Error(`Binance orderbook error: ${res.status}`);
  const data = await res.json();
  if (!data.bids || !data.asks) throw new Error('Binance returned invalid order book data');
  
  let bidTotal = 0;
  const bids = (data.bids as string[][]).slice(0, limit).map((b) => {
    const price = parseFloat(b[0]);
    const amount = parseFloat(b[1]);
    bidTotal += amount;
    return { price, amount, total: Math.round(bidTotal * 10000) / 10000 };
  });
  
  let askTotal = 0;
  const asks = (data.asks as string[][]).slice(0, limit).map((a) => {
    const price = parseFloat(a[0]);
    const amount = parseFloat(a[1]);
    askTotal += amount;
    return { price, amount, total: Math.round(askTotal * 10000) / 10000 };
  });
  
  return { bids, asks };
}

// Fetch 24h ticker data from Binance for sparklines / watchlist
export async function fetchBinanceTicker(symbol: string): Promise<{
  price: number;
  change24h: number;
  high24h: number;
  low24h: number;
  volume24h: number;
} | null> {
  try {
    const url = `https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`;
    const res = await fetchWithTimeout(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data || !data.symbol) return null;
    return {
      price: parseFloat(data.lastPrice || '0'),
      change24h: parseFloat(data.priceChangePercent || '0'),
      high24h: parseFloat(data.highPrice || '0'),
      low24h: parseFloat(data.lowPrice || '0'),
      volume24h: parseFloat(data.quoteVolume || '0'),
    };
  } catch {
    return null;
  }
}
