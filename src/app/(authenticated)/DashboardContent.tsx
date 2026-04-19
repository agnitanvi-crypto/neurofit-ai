"use client";

import { motion } from "framer-motion";
import { Heart, Footprints, Flame, Moon, Activity, Brain } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { ChartCard } from "@/components/ChartCard";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

interface DashboardContentProps {
  user: {
    name: string;
    age: number | null;
    weight_kg: number | null;
    height_cm: number | null;
  };
  latest: {
    heartRate: number | null;
    systolic: number | null;
    diastolic: number | null;
    weight: number | null;
  };
  healthMetrics: any[];
  weeklySteps: any[];
  caloriesData: any[];
  latestSleep: any;
  neuroScore: number;
  aiInsight: string;
}

export function DashboardContent({
  user,
  latest,
  healthMetrics,
  weeklySteps,
  caloriesData,
  latestSleep,
  neuroScore,
  aiInsight,
}: DashboardContentProps) {
  // Calculate BMI using actual height from profile
  const bmi = user.weight_kg && user.height_cm 
    ? (user.weight_kg / ((user.height_cm / 100) ** 2)).toFixed(1) 
    : '23.5';

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold text-foreground text-balance">
          Good morning, {user?.name?.split(" ")[0] || "User"} 👋
        </h1>
        <p className="text-muted-foreground">Here&apos;s your health overview for today</p>
      </motion.div>

      {/* User Summary + NeuroScore */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.1 }}
          className="md:col-span-2 lg:col-span-1 rounded-lg bg-card p-6 shadow-card"
        >
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary font-display font-bold text-xl">
              {user?.name?.charAt(0) || "U"}
            </div>
            <div>
              <p className="font-display font-semibold text-foreground">{user?.name || "User"}</p>
              <p className="text-sm text-muted-foreground">
                {user.age ? `Age ${user.age}` : 'Age -'} · BMI {bmi}
              </p>
            </div>
          </div>
        </motion.div>

        {/* NeuroScore */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15 }}
          className="rounded-lg bg-card p-6 shadow-card relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent" />
          <div className="relative">
            <p className="text-sm font-medium text-muted-foreground flex items-center gap-1.5">
              <Brain className="h-4 w-4" /> NeuroScore
            </p>
            <p className="text-4xl font-display font-bold text-primary tabular-nums mt-1">{neuroScore}</p>
            <p className="text-xs text-muted-foreground mt-1">out of 100</p>
          </div>
        </motion.div>

        <StatCard
          title="Heart Rate"
          value={latest.heartRate ? `${latest.heartRate} bpm` : 'N/A'}
          icon={<Heart className="h-5 w-5" />}
          trend={{ value: 3.2, positive: true }}
        />
        <StatCard
          title="Blood Pressure"
          value={latest.systolic ? `${latest.systolic}/${latest.diastolic}` : 'N/A'}
          subtitle="mmHg"
          icon={<Activity className="h-5 w-5" />}
          trend={{ value: 1.8, positive: true }}
        />
      </div>

      {/* Activity + Sleep row */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Steps Today"
          value={weeklySteps.length > 0 ? weeklySteps[weeklySteps.length - 1].steps.toLocaleString() : '0'}
          icon={<Footprints className="h-5 w-5" />}
        />
        <StatCard
          title="Calories Burned"
          value={caloriesData.length > 0 ? caloriesData[caloriesData.length - 1].burned.toLocaleString() : '0'}
          icon={<Flame className="h-5 w-5" />}
          trend={{ value: 5, positive: true }}
        />
        <StatCard
          title="Sleep"
          value={latestSleep ? `${latestSleep.hours}h` : 'N/A'}
          subtitle={latestSleep ? `Quality: ${latestSleep.quality}%` : ''}
          icon={<Moon className="h-5 w-5" />}
        />
        <StatCard
          title="Weight"
          value={latest.weight ? `${latest.weight} kg` : 'N/A'}
          icon={<Activity className="h-5 w-5" />}
          trend={{ value: 1.5, positive: true }}
        />
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Weight Trend" subtitle="Recent measurements">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={healthMetrics}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => v.slice(5)} />
              <YAxis domain={["dataMin - 0.5", "dataMax + 0.5"]} tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8, fontFamily: "JetBrains Mono" }} />
              <Line type="monotone" dataKey="weight" stroke="hsl(var(--primary))" strokeWidth={2.5} dot={{ r: 4, fill: "hsl(var(--primary))" }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Steps Per Day" subtitle="This week">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={weeklySteps}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Bar dataKey="steps" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Calories: Intake vs Burned" subtitle="This week" className="lg:col-span-2">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={caloriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Area type="monotone" dataKey="intake" stroke="hsl(var(--accent))" fill="hsl(var(--accent) / 0.15)" strokeWidth={2} />
              <Area type="monotone" dataKey="burned" stroke="hsl(var(--primary))" fill="hsl(var(--primary) / 0.15)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* AI Insight */}
      {aiInsight && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="rounded-lg bg-card p-6 shadow-card border-l-4 border-accent"
        >
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-accent/10 p-2"><Brain className="h-5 w-5 text-accent" /></div>
            <div>
              <h3 className="font-display font-semibold text-foreground">AI Insight</h3>
              <p className="mt-1 text-sm text-muted-foreground">{aiInsight}</p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
