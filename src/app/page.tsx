'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { OnboardingWizard } from '@/components/trading/onboarding';
import { TradingTerminal, SettingsView } from '@/components/trading/trading-terminal';

export default function Home() {
  const currentView = useAppStore((s) => s.currentView);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // Manually hydrate zustand persist store on client only
    useAppStore.persist.rehydrate();
    setHydrated(true);
  }, []);

  if (!hydrated) {
    return (
      <div className="flex h-screen items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="size-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
          <p className="text-muted-foreground text-sm">Loading...</p>
        </div>
      </div>
    );
  }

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
