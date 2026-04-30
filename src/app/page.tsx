'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { OnboardingWizard } from '@/components/trading/onboarding';
import { TradingTerminal, SettingsView } from '@/components/trading/trading-terminal';

export default function Home() {
  const currentView = useAppStore((s) => s.currentView);
  return (
    <main className="h-screen overflow-hidden">
      <AnimatePresence mode="wait">
        {currentView === 'onboarding' && <OnboardingWizard key="onboarding" />}
        {currentView === 'terminal' && <TradingTerminal key="terminal" />}
        {currentView === 'settings' && <SettingsView key="settings" />}
      </AnimatePresence>
    </main>
  );
}
