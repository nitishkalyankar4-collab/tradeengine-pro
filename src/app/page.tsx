'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useAppStore } from '@/lib/store';
import { OnboardingWizard } from '@/components/trading/onboarding';
import { TradingTerminal, SettingsView } from '@/components/trading/trading-terminal';

// Use useSyncExternalStore to detect client-side hydration safely
function useHydrated() {
  const subscribe = (callback: () => void) => {
    window.addEventListener('hydrate', callback);
    return () => window.removeEventListener('hydrate', callback);
  };
  return useSyncExternalStore(
    subscribe,
    () => true,  // Client: always hydrated
    () => false  // Server: never hydrated
  );
}

export default function Home() {
  const currentView = useAppStore((s) => s.currentView);
  const hydrated = useHydrated();
  const didRehydrate = useRef(false);

  useEffect(() => {
    if (!didRehydrate.current) {
      didRehydrate.current = true;
      useAppStore.persist.rehydrate();
    }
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
