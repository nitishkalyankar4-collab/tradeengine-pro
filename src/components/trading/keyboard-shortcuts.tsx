'use client';

import React, { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { BarChart3, Radio, Brain, Shield, PieChart, BookOpen, ArrowUp, ArrowDown, ArrowLeft, ArrowRight, Minus, Plus } from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { SYMBOLS, TIMEFRAMES } from './helpers';

const SHORTCUTS = [
  { category: 'Navigation', items: [
    { key: '1', label: 'Chart Tab', icon: <BarChart3 className="size-3.5" /> },
    { key: '2', label: 'Signals Tab', icon: <Radio className="size-3.5" /> },
    { key: '3', label: 'Analysis Tab', icon: <Brain className="size-3.5" /> },
    { key: '4', label: 'Risk Tab', icon: <Shield className="size-3.5" /> },
    { key: '5', label: 'Performance Tab', icon: <PieChart className="size-3.5" /> },
    { key: '6', label: 'Journal Tab', icon: <BookOpen className="size-3.5" /> },
  ]},
  { category: 'Timeframe', items: [
    { key: '+', label: 'Next Timeframe', icon: <Plus className="size-3.5" /> },
    { key: '-', label: 'Previous Timeframe', icon: <Minus className="size-3.5" /> },
  ]},
  { category: 'Symbols', items: [
    { key: '←', label: 'Previous Symbol', icon: <ArrowLeft className="size-3.5" /> },
    { key: '→', label: 'Next Symbol', icon: <ArrowRight className="size-3.5" /> },
    { key: '↑', label: 'First Symbol', icon: <ArrowUp className="size-3.5" /> },
    { key: '↓', label: 'Last Symbol', icon: <ArrowDown className="size-3.5" /> },
  ]},
  { category: 'General', items: [
    { key: 'Esc', label: 'Close Dialog / Panel', icon: null },
    { key: '?', label: 'Open Shortcuts', icon: null },
  ]},
];

const TABS = ['chart', 'signals', 'analysis', 'risk', 'performance', 'journal'] as const;

export function KeyboardShortcutsPanel({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-background border-border">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="shortcut-badge text-[11px]">?</div>
            Keyboard Shortcuts
          </DialogTitle>
          <DialogDescription>
            Navigate the terminal faster with keyboard shortcuts.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {SHORTCUTS.map((group) => (
            <div key={group.category}>
              <h4 className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">{group.category}</h4>
              <div className="grid grid-cols-2 gap-1.5">
                {group.items.map((item) => (
                  <div key={item.key} className="flex items-center justify-between px-3 py-2 rounded-lg bg-surface hover:bg-surface-hover transition-colors">
                    <span className="text-xs text-foreground flex items-center gap-2">
                      {item.icon && <span className="text-muted-foreground">{item.icon}</span>}
                      {item.label}
                    </span>
                    <span className="shortcut-badge text-[10px] min-w-6 h-6 px-1.5">{item.key}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Hook to handle keyboard shortcuts globally
export function useKeyboardShortcuts() {
  const setTerminalTab = useAppStore((s) => s.setTerminalTab);
  const setSelectedTimeframe = useAppStore((s) => s.setSelectedTimeframe);
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      // Ignore when typing in inputs
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable) return;

      const state = useAppStore.getState();

      // Tab navigation: 1-6
      if (e.key >= '1' && e.key <= '6') {
        const idx = parseInt(e.key) - 1;
        if (idx < TABS.length) {
          setTerminalTab(TABS[idx]);
          return;
        }
      }

      // ? for shortcuts
      if (e.key === '?') {
        e.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      // Esc for closing
      if (e.key === 'Escape') {
        setShortcutsOpen(false);
        return;
      }

      // Timeframe +/-
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        const currentIdx = TIMEFRAMES.indexOf(state.selectedTimeframe as typeof TIMEFRAMES[number]);
        if (currentIdx < TIMEFRAMES.length - 1) {
          setSelectedTimeframe(TIMEFRAMES[currentIdx + 1]);
        }
        return;
      }
      if (e.key === '-') {
        e.preventDefault();
        const currentIdx = TIMEFRAMES.indexOf(state.selectedTimeframe as typeof TIMEFRAMES[number]);
        if (currentIdx > 0) {
          setSelectedTimeframe(TIMEFRAMES[currentIdx - 1]);
        }
        return;
      }

      // Arrow keys for symbols
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        e.preventDefault();
        const symbols = [...SYMBOLS];
        const currentIdx = symbols.indexOf(state.selectedSymbol as typeof SYMBOLS[number]);
        const newIdx = e.key === 'ArrowUp' ? 0 : Math.max(0, currentIdx - 1);
        if (currentIdx !== newIdx) setSelectedSymbol(symbols[newIdx]);
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        e.preventDefault();
        const symbols = [...SYMBOLS];
        const currentIdx = symbols.indexOf(state.selectedSymbol as typeof SYMBOLS[number]);
        const newIdx = e.key === 'ArrowDown' ? symbols.length - 1 : Math.min(symbols.length - 1, currentIdx + 1);
        if (currentIdx !== newIdx) setSelectedSymbol(symbols[newIdx]);
        return;
      }
    };

    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [setTerminalTab, setSelectedTimeframe, setSelectedSymbol]);

  return { shortcutsOpen, setShortcutsOpen };
}
