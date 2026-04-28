import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AppView =
  | 'onboarding'
  | 'terminal'
  | 'settings';

export type OnboardingStep = 0 | 1 | 2 | 3;

// ─── OHLCV Candle ───
export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

// ─── Order Book ───
export interface OrderBookLevel {
  price: number;
  amount: number;
  total: number;
}

// ─── Technical Indicators ───
export interface IndicatorValues {
  // Trend
  ema9: number; ema21: number; ema50: number; ema100: number; ema200: number;
  sma20: number; sma50: number; sma200: number;
  macd: number; macdSignal: number; macdHistogram: number;
  adx: number; plusDI: number; minusDI: number;
  // Momentum
  rsi14: number; rsi21: number;
  stochasticK: number; stochasticD: number;
  cci: number;
  mfi: number;
  // Volatility
  bollingerUpper: number; bollingerMiddle: number; bollingerLower: number; bollingerPctB: number;
  atr14: number;
  keltnerUpper: number; keltnerLower: number;
  // Volume
  obv: number;
  vwap: number;
  volumeAvg20: number;
}

// ─── Strategy Signal ───
export type StrategyName = 'trend_following' | 'mean_reversion' | 'breakout' | 'smc';
export type SignalDirection = 'LONG' | 'SHORT' | 'NEUTRAL';
export type SignalQuality = 'A+' | 'A' | 'B' | 'C';
export type MarketRegime = 'TRENDING' | 'RANGING' | 'VOLATILE' | 'QUIET';

export interface StrategySignal {
  id: string;
  strategy: StrategyName;
  symbol: string;
  direction: SignalDirection;
  quality: SignalQuality;
  entryPrice: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  riskReward: number;
  confidence: number;
  regime: MarketRegime;
  timeframe: string;
  indicators: Record<string, number>;
  reasoning: string[];
  timestamp: number;
}

// ─── Risk State ───
export interface RiskState {
  dailyPnl: number;
  dailyPnlPercent: number;
  weeklyPnl: number;
  monthlyPnl: number;
  dailyDrawdown: number;
  weeklyDrawdown: number;
  monthlyDrawdown: number;
  maxDrawdown: number;
  openPositions: number;
  deployedCapital: number;
  deployedPercent: number;
  dailyRiskUsed: number;
  dailyRiskBudget: number;
  var95: number;
  sharpeRatio: number;
  sortinoRatio: number;
  calmarRatio: number;
  consecutiveLosses: number;
  consecutiveWins: number;
  killSwitchActive: boolean;
  killSwitchReason: string;
  tradingEnabled: boolean;
  reducedSizing: boolean;
  sizingReduction: number;
}

// ─── Performance Metrics ───
export interface PerformanceMetrics {
  totalReturn: number;
  totalReturnPercent: number;
  cagr: number;
  sharpeRatio: number;
  sortinoRatio: number;
  maxDrawdown: number;
  maxDrawdownPercent: number;
  calmarRatio: number;
  winRate: number;
  profitFactor: number;
  expectancy: number;
  avgWin: number;
  avgLoss: number;
  avgWinLossRatio: number;
  avgHoldTime: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
  bestTrade: number;
  worstTrade: number;
  recoveryFactor: number;
  ulcerIndex: number;
  maxConsecutiveLosses: number;
  maxConsecutiveWins: number;
  avgRR: number;
  currentStreak: number;
  dailyPnlData: { date: string; pnl: number }[];
  weeklyReturns: { week: string; return: number }[];
}

// ─── Engine Status ───
export type EngineStatus = 'RUNNING' | 'PAUSED' | 'PAPER' | 'STOPPED' | 'KILLED';

export interface EngineState {
  status: EngineStatus;
  uptime: number;
  lastSignal: number;
  signalsGenerated: number;
  signalsExecuted: number;
  totalPnl: number;
  winRate: number;
  marketRegime: MarketRegime;
  activeStrategies: StrategyName[];
  latency: number;
  connected: boolean;
}

// ─── Profile ───
export interface TradingProfileData {
  accountBalance: number;
  targetBalance: number;
  timelineDays: number;
  riskPerTrade: number;
  maxTotalLoss: number;
  tradesPerDay: number;
  tradingStyle: string;
  experienceLevel: string;
  exchange: string;
  leverage: number;
  emotionalTolerance: string;
  traderPersonality: string;
  preferredCoins: string;
  onboardingComplete: boolean;
  currentBalance: number;
}

// ─── Trade ───
export interface TradeData {
  id: string;
  symbol: string;
  direction: string;
  strategy: StrategyName;
  entryPrice: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  positionSize: number;
  leverage: number;
  pnl: number;
  pnlPercent: number;
  riskReward: number;
  quality: SignalQuality;
  regime: MarketRegime;
  mae: number;
  mfe: number;
  holdTime: number;
  status: 'open' | 'closed' | 'cancelled';
  enteredAt: string;
  closedAt?: string;
  createdAt: string;
}

// ─── App State ───
interface AppState {
  // Navigation
  currentView: AppView;
  setView: (view: AppView) => void;

  // Onboarding
  onboardingStep: OnboardingStep;
  setOnboardingStep: (step: OnboardingStep) => void;
  onboardingData: Partial<TradingProfileData>;
  setOnboardingData: (data: Partial<TradingProfileData>) => void;

  // Profile
  profile: TradingProfileData | null;
  setProfile: (profile: TradingProfileData) => void;

  // Trading Terminal State
  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  selectedTimeframe: string;
  setSelectedTimeframe: (tf: string) => void;

  // Market Data
  candles: Candle[];
  setCandles: (candles: Candle[]) => void;
  currentPrice: number;
  setCurrentPrice: (price: number) => void;
  priceChange24h: number;
  setPriceChange24h: (change: number) => void;
  high24h: number;
  low24h: number;
  volume24h: number;

  // Order Book
  orderBookBids: OrderBookLevel[];
  orderBookAsks: OrderBookLevel[];
  setOrderBook: (bids: OrderBookLevel[], asks: OrderBookLevel[]) => void;

  // Indicators
  indicators: IndicatorValues | null;
  setIndicators: (indicators: IndicatorValues) => void;

  // Strategy Signals
  signals: StrategySignal[];
  setSignals: (signals: StrategySignal[]) => void;
  addSignal: (signal: StrategySignal) => void;

  // Risk State
  risk: RiskState;
  setRisk: (risk: Partial<RiskState>) => void;

  // Performance
  performance: PerformanceMetrics | null;
  setPerformance: (perf: PerformanceMetrics) => void;

  // Engine
  engine: EngineState;
  setEngine: (state: Partial<EngineState>) => void;

  // Trades
  trades: TradeData[];
  setTrades: (trades: TradeData[]) => void;
  addTrade: (trade: TradeData) => void;

  // UI
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  terminalTab: 'chart' | 'signals' | 'risk' | 'performance' | 'journal';
  setTerminalTab: (tab: AppState['terminalTab']) => void;
}

const defaultProfile: TradingProfileData = {
  accountBalance: 10000,
  targetBalance: 50000,
  timelineDays: 90,
  riskPerTrade: 1,
  maxTotalLoss: 15,
  tradesPerDay: 5,
  tradingStyle: 'day_trading',
  experienceLevel: 'intermediate',
  exchange: 'binance',
  leverage: 3,
  emotionalTolerance: 'moderate',
  traderPersonality: 'risk_manager',
  preferredCoins: '["BTCUSDT","ETHUSDT","SOLUSDT"]',
  onboardingComplete: false,
  currentBalance: 10000,
};

const defaultRisk: RiskState = {
  dailyPnl: 0, dailyPnlPercent: 0,
  weeklyPnl: 0, monthlyPnl: 0,
  dailyDrawdown: 0, weeklyDrawdown: 0, monthlyDrawdown: 0,
  maxDrawdown: 0,
  openPositions: 0, deployedCapital: 0, deployedPercent: 0,
  dailyRiskUsed: 0, dailyRiskBudget: 100,
  var95: 0,
  sharpeRatio: 0, sortinoRatio: 0, calmarRatio: 0,
  consecutiveLosses: 0, consecutiveWins: 0,
  killSwitchActive: false, killSwitchReason: '',
  tradingEnabled: true, reducedSizing: false, sizingReduction: 1,
};

const defaultEngine: EngineState = {
  status: 'STOPPED',
  uptime: 0,
  lastSignal: 0,
  signalsGenerated: 0,
  signalsExecuted: 0,
  totalPnl: 0,
  winRate: 0,
  marketRegime: 'QUIET',
  activeStrategies: ['trend_following', 'mean_reversion', 'breakout', 'smc'],
  latency: 0,
  connected: false,
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Navigation
      currentView: 'onboarding' as AppView,
      setView: (view) => set({ currentView: view }),

      // Onboarding
      onboardingStep: 0 as OnboardingStep,
      setOnboardingStep: (step) => set({ onboardingStep: step }),
      onboardingData: {},
      setOnboardingData: (data) =>
        set((state) => ({
          onboardingData: { ...state.onboardingData, ...data },
        })),

      // Profile
      profile: null,
      setProfile: (profile) => set({ profile, currentView: 'terminal' }),

      // Terminal
      selectedSymbol: 'BTCUSDT',
      setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),
      selectedTimeframe: '15m',
      setSelectedTimeframe: (tf) => set({ selectedTimeframe: tf }),

      // Candles
      candles: [],
      setCandles: (candles) => set({ candles }),
      currentPrice: 67500,
      setCurrentPrice: (price) => set({ currentPrice: price }),
      priceChange24h: 0,
      setPriceChange24h: (change) => set({ priceChange24h: change }),
      high24h: 0,
      low24h: 0,
      volume24h: 0,

      // Order Book
      orderBookBids: [],
      orderBookAsks: [],
      setOrderBook: (bids, asks) => set({ orderBookBids: bids, orderBookAsks: asks }),

      // Indicators
      indicators: null,
      setIndicators: (indicators) => set({ indicators }),

      // Signals
      signals: [],
      setSignals: (signals) => set({ signals }),
      addSignal: (signal) => set((state) => ({ signals: [signal, ...state.signals].slice(0, 50) })),

      // Risk
      risk: defaultRisk,
      setRisk: (partial) => set((state) => ({ risk: { ...state.risk, ...partial } })),

      // Performance
      performance: null,
      setPerformance: (perf) => set({ performance: perf }),

      // Engine
      engine: defaultEngine,
      setEngine: (partial) => set((state) => ({ engine: { ...state.engine, ...partial } })),

      // Trades
      trades: [],
      setTrades: (trades) => set({ trades }),
      addTrade: (trade) => set((state) => ({ trades: [trade, ...state.trades] })),

      // UI
      sidebarOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      terminalTab: 'chart',
      setTerminalTab: (tab) => set({ terminalTab: tab }),
    }),
    {
      name: 'trading-engine-store',
      partialize: (state) => ({
        currentView: state.currentView,
        profile: state.profile,
        trades: state.trades,
        selectedSymbol: state.selectedSymbol,
        selectedTimeframe: state.selectedTimeframe,
      }),
    }
  )
);
