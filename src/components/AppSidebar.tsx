"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Heart,
  Activity,
  Apple,
  Moon,
  FileText,
  Target,
  Brain,
  Settings,
  Menu,
  X,
} from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

const navItems = [
  { title: "Dashboard", path: "/", icon: LayoutDashboard },
  { title: "Health Metrics", path: "/health-metrics", icon: Heart },
  { title: "Activity", path: "/activity", icon: Activity },
  { title: "Nutrition", path: "/nutrition", icon: Apple },
  { title: "Sleep", path: "/sleep", icon: Moon },
  { title: "Medical Records", path: "/medical-records", icon: FileText },
  { title: "Goals", path: "/goals", icon: Target },
  { title: "AI Insights", path: "/ai-insights", icon: Brain },
  { title: "Settings", path: "/settings", icon: Settings },
];

export function AppSidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col">
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-4 shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shrink-0 shadow-sm">
          <Brain className="h-4.5 w-4.5" />
        </div>
        {!collapsed && (
          <span className="font-display text-base font-bold text-foreground tracking-tight">NeuroFit AI</span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-0.5 p-3 overflow-y-auto">
        {navItems.map((item, i) => {
          const isActive = pathname === item.path;
          return (
            <motion.div
              key={item.path}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04 }}
            >
              <Link
                href={item.path}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.title : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150 group relative",
                  isActive
                    ? "bg-sidebar-accent text-sidebar-primary shadow-[inset_3px_0_0_hsl(var(--sidebar-primary))]"
                    : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-primary"
                )}
              >
                <item.icon className={cn("h-4.5 w-4.5 shrink-0 transition-transform duration-150", !isActive && "group-hover:scale-110")} />
                {!collapsed && <span>{item.title}</span>}
              </Link>
            </motion.div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "hidden lg:flex flex-col h-screen border-r border-sidebar-border bg-sidebar-background transition-all duration-300 ease-in-out shrink-0",
          collapsed ? "w-[68px]" : "w-[248px]"
        )}
      >
        {sidebarContent}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex h-11 shrink-0 items-center justify-center gap-2 border-t border-sidebar-border text-sidebar-foreground hover:text-sidebar-primary hover:bg-sidebar-accent/40 transition-all duration-150 text-xs font-medium"
          title={collapsed ? "Expand" : "Collapse"}
        >
          <Menu className="h-4 w-4 shrink-0" />
          {!collapsed && <span>Collapse</span>}
        </button>
      </aside>

      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(true)}
        className="fixed bottom-5 left-4 z-50 lg:hidden rounded-full bg-primary p-3 text-primary-foreground shadow-lg hover:bg-primary/90 active:scale-95 transition-all duration-150"
        aria-label="Open navigation"
      >
        <Menu className="h-5 w-5" />
      </button>

      {/* Mobile sidebar */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-foreground/50 lg:hidden"
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              className="fixed inset-y-0 left-0 z-50 w-[248px] bg-sidebar-background border-r border-sidebar-border shadow-xl lg:hidden"
            >
              <button
                onClick={() => setMobileOpen(false)}
                className="absolute right-3 top-4 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
