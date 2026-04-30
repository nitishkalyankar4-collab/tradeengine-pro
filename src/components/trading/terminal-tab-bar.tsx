'use client';

import React from 'react';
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
          <button key={t.id} onClick={() => setTerminalTab(t.id)}
            className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-t text-xs font-medium transition-all whitespace-nowrap ${
              isActive ? 'bg-surface text-primary tab-active-indicator' : 'text-muted-foreground hover:text-foreground interactive-hover'
            }`}>
            {t.icon} {t.label}
            {t.badge && (
              <span className="notification-badge absolute -top-0.5 right-0.5 bg-primary text-primary-foreground font-bold rounded-full flex items-center justify-center">
                {t.badge > 9 ? '9+' : t.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
