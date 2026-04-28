import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type AppView =
  | 'onboarding'
  | 'dashboard'
  | 'analysis'
  | 'setups'
  | 'journal'
  | 'trade-detail'
  | 'plan'
  | 'performance'
  | 'settings';

export type OnboardingStep = 0 | 1 | 2 | 3 | 4 | 5;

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
  tradingHours: string;
  traderPersonality: string;
  preferredCoins: string;
  onboardingComplete: boolean;
  currentBalance: number;
}

export interface TradingPlanData {
  expectedTrades: number;
  avgProfitPerTrade: number;
  maxAcceptableLosses: number;
  requiredWinRate: number;
  dailyTarget: number;
  weeklyTarget: number;
  riskRules: string;
  tradingSchedule: string;
  avoidConditions: string;
}

export interface TradeSetupData {
  id: string;
  asset: string;
  direction: string;
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  riskRewardRatio: string;
  positionSizeUSD: number;
  positionSizeCrypto: number;
  leverageRecommended: number;
  riskAmount: number;
  confidence: number;
  confidenceLabel: string;
  primaryTimeframe: string;
  expectedDuration: string;
  reason: string;
  planB: string;
  marketContext: string;
  entryInstructions: string;
  status: string;
  createdAt: string;
}

export interface TradeData {
  id: string;
  setupId?: string;
  asset: string;
  direction: string;
  plannedEntry: number;
  actualEntry: number;
  exitPrice: number;
  stopLoss: number;
  takeProfit: number;
  positionSizeUSD: number;
  leverage: number;
  pnl: number;
  pnlPercent: number;
  reason: string;
  whatHappened: string;
  mistakes: string;
  emotion: string;
  strategyUsed: string;
  lessonsLearned: string;
  status: string;
  enteredAt?: string;
  closedAt?: string;
  createdAt: string;
}

export interface PerformanceData {
  totalTrades: number;
  winRate: number;
  totalPnl: number;
  avgRR: number;
  maxDrawdown: number;
  profitFactor: number;
  currentStreak: number;
  bestStreak: number;
  worstStreak: number;
}

export interface MarketData {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
}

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
  loadProfile: () => Promise<void>;

  // Trading Plan
  plan: TradingPlanData | null;
  setPlan: (plan: TradingPlanData) => void;

  // Trade Setups
  setups: TradeSetupData[];
  setSetups: (setups: TradeSetupData[]) => void;
  addSetup: (setup: TradeSetupData) => void;
  updateSetup: (id: string, data: Partial<TradeSetupData>) => void;

  // Trades
  trades: TradeData[];
  setTrades: (trades: TradeData[]) => void;
  addTrade: (trade: TradeData) => void;
  updateTrade: (id: string, data: Partial<TradeData>) => void;

  // Performance
  performance: PerformanceData | null;
  setPerformance: (perf: PerformanceData) => void;
  calculatePerformance: () => void;

  // Market Data
  marketData: MarketData[];
  setMarketData: (data: MarketData[]) => void;

  // Selected trade for detail view
  selectedTradeId: string | null;
  setSelectedTradeId: (id: string | null) => void;

  // Active trade
  activeTradeId: string | null;
  setActiveTradeId: (id: string | null) => void;

  // Analysis data
  dailyAnalysis: any | null;
  setDailyAnalysis: (data: any) => void;

  // UI state
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;

  // Profile ID from DB
  profileDbId: string | null;
  setProfileDbId: (id: string) => void;
}

const defaultProfile: TradingProfileData = {
  accountBalance: 100,
  targetBalance: 500,
  timelineDays: 30,
  riskPerTrade: 2,
  maxTotalLoss: 20,
  tradesPerDay: 3,
  tradingStyle: 'day_trading',
  experienceLevel: 'beginner',
  exchange: 'binance',
  leverage: 5,
  emotionalTolerance: 'medium',
  tradingHours: '{}',
  traderPersonality: 'day_trader',
  preferredCoins: '["BTC","ETH","SOL"]',
  onboardingComplete: false,
  currentBalance: 100,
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
      setProfile: (profile) => set({ profile, currentView: 'dashboard' }),
      loadProfile: async () => {
        try {
          const res = await fetch('/api/profile');
          if (res.ok) {
            const data = await res.json();
            if (data && data.onboardingComplete) {
              set({ profile: data, profileDbId: data.dbId, currentView: 'dashboard' });
            }
          }
        } catch {}
      },

      // Trading Plan
      plan: null,
      setPlan: (plan) => set({ plan }),

      // Trade Setups
      setups: [],
      setSetups: (setups) => set({ setups }),
      addSetup: (setup) => set((state) => ({ setups: [setup, ...state.setups] })),
      updateSetup: (id, data) =>
        set((state) => ({
          setups: state.setups.map((s) => (s.id === id ? { ...s, ...data } : s)),
        })),

      // Trades
      trades: [],
      setTrades: (trades) => set({ trades }),
      addTrade: (trade) => set((state) => ({ trades: [trade, ...state.trades] })),
      updateTrade: (id, data) =>
        set((state) => ({
          trades: state.trades.map((t) => (t.id === id ? { ...t, ...data } : t)),
        })),

      // Performance
      performance: null,
      setPerformance: (perf) => set({ performance: perf }),
      calculatePerformance: () => {
        const trades = get().trades.filter((t) => t.status !== 'open');
        if (trades.length === 0) return;

        const wins = trades.filter((t) => t.pnl > 0).length;
        const losses = trades.filter((t) => t.pnl <= 0).length;
        const grossProfit = trades.filter((t) => t.pnl > 0).reduce((s, t) => s + t.pnl, 0);
        const grossLoss = Math.abs(trades.filter((t) => t.pnl <= 0).reduce((s, t) => s + t.pnl, 0));
        const totalPnl = trades.reduce((s, t) => s + t.pnl, 0);

        // Calculate streaks
        let currentStreak = 0;
        let bestStreak = 0;
        let worstStreak = 0;
        let streak = 0;
        for (const trade of [...trades].reverse()) {
          if (trade.pnl > 0) {
            streak = streak > 0 ? streak + 1 : 1;
            worstStreak = 0;
          } else {
            streak = streak < 0 ? streak - 1 : -1;
            bestStreak = 0;
          }
          if (streak > bestStreak) bestStreak = streak;
          if (streak < worstStreak) worstStreak = Math.abs(streak);
        }
        currentStreak = streak;

        // Max drawdown
        let peak = 0;
        let maxDD = 0;
        let running = 0;
        for (const trade of trades) {
          running += trade.pnl;
          if (running > peak) peak = running;
          const dd = peak - running;
          if (dd > maxDD) maxDD = dd;
        }

        set({
          performance: {
            totalTrades: trades.length,
            winRate: trades.length > 0 ? (wins / trades.length) * 100 : 0,
            totalPnl,
            avgRR: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 999 : 0,
            maxDrawdown: maxDD,
            profitFactor: grossLoss > 0 ? grossProfit / grossLoss : grossProfit > 0 ? 999 : 0,
            currentStreak,
            bestStreak,
            worstStreak,
          },
        });
      },

      // Market Data
      marketData: [],
      setMarketData: (data) => set({ marketData: data }),

      // Selected trade
      selectedTradeId: null,
      setSelectedTradeId: (id) => set({ selectedTradeId: id }),

      // Active trade
      activeTradeId: null,
      setActiveTradeId: (id) => set({ activeTradeId: id }),

      // Analysis
      dailyAnalysis: null,
      setDailyAnalysis: (data) => set({ dailyAnalysis: data }),

      // UI
      sidebarOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      // Profile DB ID
      profileDbId: null,
      setProfileDbId: (id) => set({ profileDbId: id }),
    }),
    {
      name: 'trading-mentor-store',
      partialize: (state) => ({
        currentView: state.currentView,
        profile: state.profile,
        profileDbId: state.profileDbId,
        trades: state.trades,
        plan: state.plan,
      }),
    }
  )
);
