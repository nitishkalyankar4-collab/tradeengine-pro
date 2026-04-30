// ──────────────────────────────────────────────────────────────
// CHART COMPUTATION HELPERS
// ──────────────────────────────────────────────────────────────

export function computeEmaArray(data: number[], period: number): (number | null)[] {
  const result: (number | null)[] = [];
  if (data.length < period) return data.map(() => null);
  const k = 2 / (period + 1);
  let prev = 0;
  for (let i = 0; i < period; i++) prev += data[i];
  prev /= period;
  for (let i = 0; i < data.length; i++) {
    if (i < period - 1) { result.push(null); }
    else if (i === period - 1) { result.push(prev); }
    else { prev = data[i] * k + prev * (1 - k); result.push(prev); }
  }
  return result;
}

export function computeBBArray(closes: number[], period: number, mult: number) {
  const upper: (number | null)[] = [], middle: (number | null)[] = [], lower: (number | null)[] = [];
  for (let i = 0; i < closes.length; i++) {
    if (i < period - 1) { upper.push(null); middle.push(null); lower.push(null); continue; }
    const sl = closes.slice(i - period + 1, i + 1);
    const mean = sl.reduce((s, v) => s + v, 0) / period;
    let variance = 0;
    for (const v of sl) variance += (v - mean) ** 2;
    const std = Math.sqrt(variance / period);
    upper.push(mean + mult * std); middle.push(mean); lower.push(mean - mult * std);
  }
  return { upper, middle, lower };
}

export function niceScale(min: number, max: number, targetTicks: number): number[] {
  const range = max - min || 1;
  const rough = range / targetTicks;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const residual = rough / mag;
  const step = residual <= 1.5 ? mag : residual <= 3 ? 2 * mag : residual <= 7 ? 5 * mag : 10 * mag;
  const ticks: number[] = [];
  let tick = Math.ceil(min / step) * step;
  while (tick <= max) { ticks.push(tick); tick += step; }
  return ticks;
}
