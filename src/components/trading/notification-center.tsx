'use client';

import React, { useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, TrendingUp, AlertTriangle, ArrowLeftRight, Cpu, CheckCheck } from 'lucide-react';
import { useAppStore, type AppNotification } from '@/lib/store';

const NOTIFICATION_ICONS: Record<AppNotification['type'], { icon: React.ReactNode; color: string }> = {
  signal: { icon: <TrendingUp className="size-3.5" />, color: 'text-profit' },
  risk: { icon: <AlertTriangle className="size-3.5" />, color: 'text-warning' },
  trade: { icon: <ArrowLeftRight className="size-3.5" />, color: 'text-blue-400' },
  system: { icon: <Cpu className="size-3.5" />, color: 'text-muted-foreground' },
};

function relativeTime(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 60000) return 'just now';
  if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`;
  if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`;
  return `${Math.floor(diff / 86400000)}d ago`;
}

export function NotificationCenter({ open, onClose }: { open: boolean; onClose: () => void }) {
  const notifications = useAppStore((s) => s.notifications);
  const markNotificationRead = useAppStore((s) => s.markNotificationRead);
  const markAllNotificationsRead = useAppStore((s) => s.markAllNotificationsRead);
  const unreadCount = notifications.filter((n) => !n.read).length;
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open, onClose]);

  // Close on escape
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={dropdownRef}
          initial={{ opacity: 0, y: -8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.15, ease: 'easeOut' }}
          className="notification-dropdown absolute top-full right-0 mt-2 w-80 sm:w-96 z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-primary" />
              <span className="text-sm font-semibold">Notifications</span>
              {unreadCount > 0 && (
                <span className="notification-badge bg-primary text-primary-foreground font-bold rounded-full text-[10px] flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={() => markAllNotificationsRead()}
                className="flex items-center gap-1 text-[11px] text-muted-foreground hover:text-primary transition-colors"
              >
                <CheckCheck className="size-3" />
                Mark all read
              </button>
            )}
          </div>

          {/* Notification list */}
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <Bell className="size-8 mb-2 opacity-30" />
                <p className="text-xs">No notifications yet</p>
              </div>
            ) : (
              notifications.slice(0, 20).map((notification, i) => {
                const config = NOTIFICATION_ICONS[notification.type];
                return (
                  <motion.div
                    key={notification.id}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.15, delay: i * 0.03 }}
                    className={`notification-item ${!notification.read ? 'notification-unread' : ''}`}
                    onClick={() => markNotificationRead(notification.id)}
                  >
                    <div className="flex gap-3">
                      <div className={`shrink-0 mt-0.5 ${config.color}`}>
                        {config.icon}
                      </div>
                      <div className="flex-1 min-w-0 pl-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-foreground truncate">{notification.title}</span>
                          <span className="text-[10px] text-muted-foreground shrink-0">{relativeTime(notification.timestamp)}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">{notification.message}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function NotificationBell({ onClick }: { onClick: () => void }) {
  const unreadCount = useAppStore((s) => s.notifications.filter((n) => !n.read).length);

  return (
    <button
      onClick={onClick}
      className="relative size-8 flex items-center justify-center rounded-md interactive-hover"
      aria-label="Notifications"
    >
      <Bell className="size-4 text-muted-foreground" />
      {unreadCount > 0 && (
        <motion.span
          key={unreadCount}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 500, damping: 15 }}
          className="absolute -top-0.5 -right-0.5 notification-badge bg-loss text-white font-bold rounded-full flex items-center justify-center"
          style={{ boxShadow: '0 0 8px oklch(0.65 0.22 25 / 50%)' }}
        >
          {unreadCount > 9 ? '9+' : unreadCount}
        </motion.span>
      )}
    </button>
  );
}
