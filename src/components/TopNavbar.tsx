"use client";

import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { Bell, LogOut, Moon, Sun, ExternalLink } from "lucide-react";
import { useState, useTransition, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { logout } from "@/lib/supabase/actions/auth";
import { getNotifications, getUnreadCount, markAllNotificationsRead } from "@/lib/supabase/actions/notifications";
import type { Notification } from "@/lib/supabase/actions/notifications";
import Link from "next/link";

export function TopNavbar() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [showNotifs, setShowNotifs] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loadingNotifs, setLoadingNotifs] = useState(false);

  // Load notifications on mount
  useEffect(() => {
    loadNotifications();
  }, []);

  const loadNotifications = async () => {
    try {
      const [notifs, count] = await Promise.all([
        getNotifications(5), // Get last 5 notifications for dropdown
        getUnreadCount()
      ]);
      setNotifications(notifs);
      setUnreadCount(count);
    } catch (error) {
      console.error('Failed to load notifications:', error);
      // Gracefully handle when table doesn't exist yet
      setNotifications([]);
      setUnreadCount(0);
    }
  };

  const handleNotificationClick = async () => {
    if (!showNotifs) {
      // Opening dropdown - mark all as read and auto-close after 5 seconds
      setShowNotifs(true);
      
      // Auto-close after 5 seconds
      setTimeout(() => {
        setShowNotifs(false);
      }, 5000);
      
      if (unreadCount > 0) {
        setLoadingNotifs(true);
        try {
          await markAllNotificationsRead();
          setUnreadCount(0);
          // Update local state
          setNotifications(prev => prev.map(n => ({ ...n, read: true, read_at: new Date().toISOString() })));
        } catch (error) {
          console.error('Failed to mark notifications as read:', error);
          // Don't crash if table doesn't exist yet
        } finally {
          setLoadingNotifs(false);
        }
      }
    } else {
      setShowNotifs(false);
    }
  };

  const handleLogout = () => {
    startTransition(async () => {
      await logout();
    });
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-border bg-card/90 backdrop-blur-sm px-4 md:px-6 shadow-[0_1px_0_0_hsl(var(--border))]">
      <div>
        <h2 className="font-display text-base font-bold text-foreground lg:hidden tracking-tight">NeuroFit AI</h2>
      </div>
      <div className="flex items-center gap-1">
        <button
          onClick={toggleTheme}
          className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-150 active:scale-90"
          aria-label="Toggle theme"
        >
          {theme === "light" ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
        </button>

        <div className="relative">
          <button
            onClick={handleNotificationClick}
            className="relative rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground transition-all duration-150 active:scale-90"
            aria-label="Notifications"
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-destructive text-[9px] font-bold text-white leading-none">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {showNotifs && (
              <motion.div
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-12 z-50 w-80 rounded-xl bg-card shadow-[var(--shadow-card-hover)] border border-border overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-border/60 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-sm text-foreground">Notifications</h3>
                  {unreadCount === 0 && <span className="text-xs text-muted-foreground">All caught up</span>}
                </div>

                <div className="max-h-80 overflow-y-auto">
                  {loadingNotifs ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">Loading...</div>
                  ) : notifications.length === 0 ? (
                    <div className="p-6 text-center">
                      <Bell className="h-8 w-8 mx-auto text-muted-foreground/40 mb-2" />
                      <p className="text-sm text-muted-foreground">No notifications yet</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <Link
                        key={n.id}
                        href={n.action_url || '/notifications'}
                        className="flex items-start gap-3 p-3.5 hover:bg-muted/50 transition-colors border-b border-border/40 last:border-0 group"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{n.title}</p>
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">{n.message}</p>
                          <p className="mt-1.5 text-[10px] text-muted-foreground/70 font-medium">{formatTime(n.created_at)}</p>
                        </div>
                        {n.action_url && (
                          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground/40 group-hover:text-muted-foreground flex-shrink-0 mt-0.5 transition-colors" />
                        )}
                      </Link>
                    ))
                  )}
                </div>

                <div className="p-2.5 border-t border-border/60 bg-muted/30">
                  <Link
                    href="/notifications"
                    className="block w-full rounded-lg px-3 py-2 text-center text-xs font-semibold text-primary hover:bg-primary/10 transition-colors"
                  >
                    View all notifications
                  </Link>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-3 ml-1 pl-3 border-l border-border">
          <div className="hidden sm:flex flex-col items-end">
            <p className="text-sm font-semibold text-foreground leading-none">{user?.name}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{user?.email}</p>
          </div>
          <div className="h-8 w-8 rounded-full bg-primary/15 ring-2 ring-primary/20 flex items-center justify-center text-primary font-display font-bold text-sm shrink-0">
            {user?.name?.charAt(0) || "U"}
          </div>
          <button
            onClick={handleLogout}
            disabled={isPending}
            className="rounded-lg p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-all duration-150 active:scale-90 disabled:opacity-50"
            aria-label="Logout"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
