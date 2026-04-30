import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AppView = 'onboarding' | 'terminal' | 'settings';
export type OnboardingStep = 0 | 1 | 2;

// ─── OHLCV Candle (canonical type) ───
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

// ─── Technical Indicators (complete set) ───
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
  williamsR: number;
  // Volatility
  bollingerUpper: number; bollingerMiddle: number; bollingerLower: number; bollingerPctB: number;
  atr14: number;
  atrPercentile: number;
  keltnerUpper: number; keltnerLower: number;
  donchianUpper: number; donchianLower: number;
  // Volume
  obv: number;
  vwap: number;
  volumeAvg20: number;
  volumeRate: number;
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
  maxConsecutiveLosses: number;
  maxConsecutiveWins: number;
  killSwitchActive: boolean;
  killSwitchReason: string;
  tradingEnabled: boolean;
  reducedSizing: boolean;
  sizingReduction: number;
  winRate: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  expectancy: number;
  totalTrades: number;
  winningTrades: number;
  losingTrades: number;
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
  equityCurve: { date: string; balance: number; pnl: number }[];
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

// ─── Notification ───
export interface AppNotification {
  id: string;
  type: 'signal' | 'risk' | 'trade' | 'system';
  title: string;
  message: string;
  timestamp: number;
  read: boolean;
}

// ─── App State ───
interface AppState {
  currentView: AppView;
  setView: (view: AppView) => void;

  onboardingStep: OnboardingStep;
  setOnboardingStep: (step: OnboardingStep) => void;
  onboardingData: Partial<TradingProfileData>;
  setOnboardingData: (data: Partial<TradingProfileData>) => void;

  profile: TradingProfileData | null;
  setProfile: (profile: TradingProfileData) => void;

  selectedSymbol: string;
  setSelectedSymbol: (symbol: string) => void;
  selectedTimeframe: string;
  setSelectedTimeframe: (tf: string) => void;

  candles: Candle[];
  setCandles: (candles: Candle[]) => void;
  currentPrice: number;
  setCurrentPrice: (price: number) => void;
  priceChange24h: number;
  setPriceChange24h: (change: number) => void;
  high24h: number;
  setHigh24h: (v: number) => void;
  low24h: number;
  setLow24h: (v: number) => void;
  volume24h: number;
  setVolume24h: (v: number) => void;

  orderBookBids: OrderBookLevel[];
  orderBookAsks: OrderBookLevel[];
  setOrderBook: (bids: OrderBookLevel[], asks: OrderBookLevel[]) => void;

  indicators: IndicatorValues | null;
  setIndicators: (indicators: IndicatorValues) => void;

  signals: StrategySignal[];
  setSignals: (signals: StrategySignal[]) => void;
  addSignal: (signal: StrategySignal) => void;

  risk: RiskState;
  setRisk: (risk: Partial<RiskState>) => void;

  performance: PerformanceMetrics | null;
  setPerformance: (perf: PerformanceMetrics) => void;

  engine: EngineState;
  setEngine: (state: Partial<EngineState>) => void;

  trades: TradeData[];
  setTrades: (trades: TradeData[]) => void;
  addTrade: (trade: TradeData) => void;

  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  terminalTab: 'chart' | 'signals' | 'analysis' | 'risk' | 'performance' | 'journal';
  setTerminalTab: (tab: AppState['terminalTab']) => void;

  notifications: AppNotification[];
  addNotification: (notification: AppNotification) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  settingsNotifications: { signalAlerts: boolean; riskWarnings: boolean; priceAlerts: boolean; tradeNotifications: boolean };
  setSettingsNotifications: (n: AppState['settingsNotifications']) => void;
  settingsDisplay: { theme: 'dark' | 'light'; chartStyle: 'candle' | 'line'; defaultTimeframe: string };
  setSettingsDisplay: (d: AppState['settingsDisplay']) => void;
  settingsRisk: { maxDailyLossPct: number; maxTotalLossPct: number; maxOpenPositions: number; killSwitch: boolean };
  setSettingsRisk: (r: AppState['settingsRisk']) => void;
}

const MAX_TRADES = 500;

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
  maxConsecutiveLosses: 0, maxConsecutiveWins: 0,
  killSwitchActive: false, killSwitchReason: '',
  tradingEnabled: true, reducedSizing: false, sizingReduction: 1,
  winRate: 0, profitFactor: 0, avgWin: 0, avgLoss: 0,
  expectancy: 0, totalTrades: 0, winningTrades: 0, losingTrades: 0,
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
    (set) => ({
      currentView: 'onboarding' as AppView,
      setView: (view) => set({ currentView: view }),

      onboardingStep: 0 as OnboardingStep,
      setOnboardingStep: (step) => set({ onboardingStep: step }),
      onboardingData: {},
      setOnboardingData: (data) =>
        set((state) => ({ onboardingData: { ...state.onboardingData, ...data } })),

      profile: null,
      setProfile: (profile) => set({ profile, currentView: 'terminal' }),

      selectedSymbol: 'BTCUSDT',
      setSelectedSymbol: (symbol) => set({ selectedSymbol: symbol }),
      selectedTimeframe: '15m',
      setSelectedTimeframe: (tf) => set({ selectedTimeframe: tf }),

      candles: [],
      setCandles: (candles) => set({ candles }),
      currentPrice: 67500,
      setCurrentPrice: (price) => set({ currentPrice: price }),
      priceChange24h: 0,
      setPriceChange24h: (change) => set({ priceChange24h: change }),
      high24h: 0,
      setHigh24h: (v) => set({ high24h: v }),
      low24h: 0,
      setLow24h: (v) => set({ low24h: v }),
      volume24h: 0,
      setVolume24h: (v) => set({ volume24h: v }),

      orderBookBids: [],
      orderBookAsks: [],
      setOrderBook: (bids, asks) => set({ orderBookBids: bids, orderBookAsks: asks }),

      indicators: null,
      setIndicators: (indicators) => set({ indicators }),

      signals: [],
      setSignals: (signals) => set({ signals }),
      addSignal: (signal) => set((state) => ({ signals: [signal, ...state.signals].slice(0, 50) })),

      risk: defaultRisk,
      setRisk: (partial) => set((state) => ({ risk: { ...state.risk, ...partial } })),

      performance: null,
      setPerformance: (perf) => set({ performance: perf }),

      engine: defaultEngine,
      setEngine: (partial) => set((state) => ({ engine: { ...state.engine, ...partial } })),

      trades: [],
      setTrades: (trades) => set({ trades }),
      addTrade: (trade) => set((state) => ({ trades: [trade, ...state.trades].slice(0, MAX_TRADES) })),

      sidebarOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      terminalTab: 'chart',
      setTerminalTab: (tab) => set({ terminalTab: tab }),

      notifications: [
        { id: 'n1', type: 'signal', title: 'BTC LONG Signal', message: 'Trend Following strategy detected bullish divergence on 15m timeframe. Entry: $67,450.', timestamp: Date.now() - 120000, read: false },
        { id: 'n2', type: 'risk', title: 'High Volatility Warning', message: 'ATR percentile above 85%. Consider reducing position sizes on ETHUSDT.', timestamp: Date.now() - 300000, read: false },
        { id: 'n3', type: 'trade', title: 'SOLUSDT Trade Closed', message: 'Short position closed at +2.4% profit. Risk reward: 1:3.2 achieved.', timestamp: Date.now() - 600000, read: false },
        { id: 'n4', type: 'system', title: 'Engine Status Update', message: 'Trading engine restarted successfully. All strategies re-initialized.', timestamp: Date.now() - 1800000, read: true },
        { id: 'n5', type: 'signal', title: 'ETH Breakout Alert', message: 'Price broke above key resistance at $3,850 with strong volume.', timestamp: Date.now() - 3600000, read: true },
        { id: 'n6', type: 'risk', title: 'Daily Loss Limit Alert', message: 'Daily P&L approaching -2% threshold. Reduced sizing activated.', timestamp: Date.now() - 7200000, read: true },
        { id: 'n7', type: 'trade', title: 'BTCUSDT Stop Loss Hit', message: 'Long position stopped out at $66,800. Loss: -1.2%. Review your entry criteria.', timestamp: Date.now() - 10800000, read: true },
        { id: 'n8', type: 'system', title: 'Data Feed Connected', message: 'Binance WebSocket connected. Streaming real-time market data.', timestamp: Date.now() - 14400000, read: true },
      ],
      addNotification: (notification) => set((state) => ({ notifications: [notification, ...state.notifications].slice(0, 50) })),
      markNotificationRead: (id) => set((state) => ({ notifications: state.notifications.map((n) => n.id === id ? { ...n, read: true } : n) })),
      markAllNotificationsRead: () => set((state) => ({ notifications: state.notifications.map((n) => ({ ...n, read: true })) })),

      settingsNotifications: { signalAlerts: true, riskWarnings: true, priceAlerts: true, tradeNotifications: true },
      setSettingsNotifications: (n) => set({ settingsNotifications: n }),
      settingsDisplay: { theme: 'dark', chartStyle: 'candle', defaultTimeframe: '15m' },
      setSettingsDisplay: (d) => set({ settingsDisplay: d }),
      settingsRisk: { maxDailyLossPct: 5, maxTotalLossPct: 20, maxOpenPositions: 5, killSwitch: false },
      setSettingsRisk: (r) => set({ settingsRisk: r }),
    }),
    {
      name: 'trading-engine-store',
      skipHydration: true,
      partialize: (state) => ({
        currentView: state.currentView,
        profile: state.profile,
        trades: state.trades.slice(0, MAX_TRADES),
        selectedSymbol: state.selectedSymbol,
        selectedTimeframe: state.selectedTimeframe,
      }),
    }
  )
);
