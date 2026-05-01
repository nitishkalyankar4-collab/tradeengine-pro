'use client';

import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart3, Radio, Brain, Shield, PieChart, BookOpen } from 'lucide-react';
import { useAppStore } from '@/lib/store';

export function TerminalTabBar({ signalCount }: { signalCount: number }) {
  const terminalTab = useAppStore((s) => s.terminalTab);
  const setTerminalTab = useAppStore((s) => s.setTerminalTab);

  const tabs: { id: typeof terminalTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'chart', label: 'Chart', icon: <BarChart3 className="size-3.5" /> },
    { id: 'signals', label: 'Signals', icon: <Radio className="size-3.5" />, badge: signalCount > 0 ? signalCount : undefined },
    { id: 'analysis', label: 'Analysis', icon: <Brain className="size-3.5" /> },
    { id: 'risk', label: 'Risk', icon: <Shield className="size-3.5" /> },
    { id: 'performance', label: 'Perf', icon: <PieChart className="size-3.5" /> },
    { id: 'journal', label: 'Journal', icon: <BookOpen className="size-3.5" /> },
  ];

  return (
    <div className="flex items-center gap-0.5 px-3 py-1.5 border-b border-border bg-background/50 overflow-x-auto shrink-0">
      {tabs.map((t) => {
        const isActive = terminalTab === t.id;
        return (
          <motion.button
            key={t.id}
            onClick={() => setTerminalTab(t.id)}
            whileTap={{ scale: 0.97 }}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-t text-xs font-medium transition-all duration-200 whitespace-nowrap ${
              isActive
                ? 'bg-surface text-primary tab-glow-underline'
                : 'text-muted-foreground hover:text-foreground tab-hover-glow'
            }`}>
            <AnimatePresence mode="wait">
              {isActive && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.8, opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="flex items-center gap-1.5">
                  {t.icon} {t.label}
                </motion.div>
              )}
              {!isActive && (
                <motion.div
                  initial={{ scale: 1, opacity: 1 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex items-center gap-1.5">
                  {t.icon} {t.label}
                </motion.div>
              )}
            </AnimatePresence>
            {/* Signal badge with bounce animation triggered by key change */}
            {t.badge && (
              <motion.span
                key={signalCount}
                initial={{ scale: 0.5 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 500, damping: 15 }}
                className="notification-badge absolute -top-0.5 right-0.5 bg-primary text-primary-foreground font-bold rounded-full flex items-center justify-center"
                style={{ boxShadow: '0 0 8px oklch(0.72 0.19 165 / 40%)' }}>
                {t.badge > 9 ? '9+' : t.badge}
              </motion.span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
