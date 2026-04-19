"use client";

import { motion } from "framer-motion";
import { Brain, Heart, AlertTriangle, TrendingUp, TrendingDown, Minus, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const trendIcon = { 
  improving: <TrendingUp className="h-4 w-4" />, 
  declining: <TrendingDown className="h-4 w-4" />, 
  stable: <Minus className="h-4 w-4" /> 
};

const priorityColors = { 
  high: "bg-destructive/10 text-destructive", 
  medium: "bg-accent/10 text-accent", 
  low: "bg-primary/10 text-primary",
  urgent: "bg-destructive/10 text-destructive",
};

interface AIInsightsContentProps {
  neuroScore: number;
  heartRisk: {
    score: number;
    level: string;
    trend: 'improving' | 'declining' | 'stable';
  };
  diabetesRisk: {
    score: number;
    level: string;
    trend: 'improving' | 'declining' | 'stable';
  };
  recommendations: Array<{
    id: string;
    title: string;
    description: string;
    priority: 'low' | 'medium' | 'high' | 'urgent';
  }>;
}

export function AIInsightsContent({
  neuroScore,
  heartRisk,
  diabetesRisk,
  recommendations,
}: AIInsightsContentProps) {
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold text-foreground">AI Insights</h1>
        <p className="text-muted-foreground">AI-powered analysis of your health data</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative overflow-hidden rounded-lg bg-card p-8 shadow-card"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-secondary/5" />
        <div className="relative flex flex-col items-center gap-4 sm:flex-row sm:gap-8">
          <div className="relative flex h-32 w-32 items-center justify-center">
            <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
              <motion.circle
                cx="50" cy="50" r="42" fill="none"
                stroke="hsl(var(--primary))" strokeWidth="8" strokeLinecap="round"
                strokeDasharray={`${2 * Math.PI * 42}`}
                initial={{ strokeDashoffset: 2 * Math.PI * 42 }}
                animate={{ strokeDashoffset: 2 * Math.PI * 42 * (1 - neuroScore / 100) }}
                transition={{ duration: 1.2, ease: "easeOut" }}
              />
            </svg>
            <div className="text-center">
              <p className="text-3xl font-display font-bold text-primary tabular-nums">{neuroScore}</p>
              <p className="text-xs text-muted-foreground">/ 100</p>
            </div>
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-foreground">Your NeuroScore</h2>
            <p className="mt-1 text-muted-foreground max-w-md">
              Based on your recent health data, your overall wellness score is {neuroScore >= 75 ? "above average" : neuroScore >= 50 ? "average" : "below average"}. 
              {neuroScore >= 75 ? " Keep up the good work on cardiovascular fitness." : " Focus on improving your health metrics."}
            </p>
          </div>
        </div>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2">
        {[
          { title: "Heart Risk", icon: <Heart className="h-5 w-5" />, ...heartRisk },
          { title: "Diabetes Risk", icon: <AlertTriangle className="h-5 w-5" />, ...diabetesRisk },
        ].map((risk) => (
          <motion.div
            key={risk.title}
            whileHover={{ y: -4 }}
            className="rounded-lg bg-card p-6 shadow-card hover:shadow-card-hover transition-shadow"
          >
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-primary/10 p-2 text-primary">{risk.icon}</div>
                <h3 className="font-display font-semibold text-foreground">{risk.title}</h3>
              </div>
              <span className={cn("flex items-center gap-1 text-xs font-medium capitalize", risk.trend === "improving" ? "text-success" : "text-muted-foreground")}>
                {trendIcon[risk.trend]} {risk.trend}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-display font-bold text-foreground tabular-nums">{risk.score}%</span>
              <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium",
                risk.level === "Low" ? "bg-success/10 text-success" : risk.level === "Medium" ? "bg-accent/10 text-accent" : "bg-destructive/10 text-destructive"
              )}>
                {risk.level}
              </span>
            </div>
            <div className="mt-3 h-2 w-full rounded-full bg-muted overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${risk.score}%` }}
                transition={{ duration: 0.8 }}
                className={cn("h-full rounded-full", risk.level === "Low" ? "bg-success" : risk.level === "Medium" ? "bg-accent" : "bg-destructive")}
              />
            </div>
          </motion.div>
        ))}
      </div>

      <div>
        <div className="mb-4 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-accent" />
          <h2 className="font-display text-lg font-semibold text-foreground">Recommendations</h2>
        </div>
        <div className="space-y-3">
          {recommendations.map((rec, i) => (
            <motion.div
              key={rec.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="rounded-lg bg-card p-5 shadow-card hover:shadow-card-hover transition-shadow"
            >
              <div className="flex items-start gap-3">
                <div className={cn("mt-0.5 rounded-full px-2 py-0.5 text-xs font-medium capitalize", priorityColors[rec.priority])}>
                  {rec.priority}
                </div>
                <div>
                  <h4 className="font-display font-semibold text-foreground">{rec.title}</h4>
                  <p className="mt-1 text-sm text-muted-foreground">{rec.description}</p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
