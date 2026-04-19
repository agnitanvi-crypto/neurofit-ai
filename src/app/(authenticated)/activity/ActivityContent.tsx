"use client";

import { useState, useTransition, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Footprints, Flame, Timer, TrendingUp, Plus, X } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { ChartCard } from "@/components/ChartCard";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { addActivity } from "@/lib/supabase/actions/activity";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface ActivityContentProps {
  todaySteps: number;
  totalCalories: number;
  totalDuration: number;
  avgSteps: number;
  weeklySteps: Array<{ day: string; steps: number }>;
  caloriesData: Array<{ day: string; burned: number }>;
  activityLogs: Array<{
    id: string;
    date: string;
    type: string;
    duration: number;
    calories: number;
    distance: number;
  }>;
}

export function ActivityContent({
  todaySteps,
  totalCalories,
  totalDuration,
  avgSteps,
  weeklySteps,
  caloriesData,
  activityLogs,
}: ActivityContentProps) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ 
    type: "Running", 
    title: "", 
    duration: "", 
    calories: "", 
    distance: "", 
    steps: "",
    intensity: "moderate",
    notes: ""
  });
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  useEffect(() => {
    const mainContent = document.getElementById('main-content');
    if (showModal) {
      if (mainContent) mainContent.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      if (mainContent) mainContent.style.overflow = 'auto';
      document.body.style.overflow = 'unset';
    }
    return () => {
      if (mainContent) mainContent.style.overflow = 'auto';
      document.body.style.overflow = 'unset';
    };
  }, [showModal]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    
    startTransition(async () => {
      try {
        await addActivity({
          type: form.type,
          title: form.title,
          duration: Number(form.duration),
          calories: Number(form.calories),
          distance: form.distance ? Number(form.distance) : undefined,
          steps: form.steps ? Number(form.steps) : undefined,
          intensity: form.intensity as 'low' | 'moderate' | 'high' | 'very_high',
          notes: form.notes || undefined
        });
        
        toast.success("Activity added successfully!");
        setShowModal(false);
        setForm({ type: "Running", title: "", duration: "", calories: "", distance: "", steps: "", intensity: "moderate", notes: "" });
        router.refresh();
      } catch (error) {
        toast.error("Failed to add activity");
        console.error(error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Activity</h1>
          <p className="text-muted-foreground">Track your workouts and daily movement</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
          <Plus className="h-4 w-4" /> Add Activity
        </button>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Steps Today" value={todaySteps.toLocaleString()} icon={<Footprints className="h-5 w-5" />} />
        <StatCard title="Total Calories" value={totalCalories.toLocaleString()} subtitle="This week" icon={<Flame className="h-5 w-5" />} />
        <StatCard title="Workout Time" value={`${totalDuration} min`} subtitle="This week" icon={<Timer className="h-5 w-5" />} />
        <StatCard title="Avg Steps" value={avgSteps.toLocaleString()} icon={<TrendingUp className="h-5 w-5" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Daily Steps" subtitle="This week">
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

        <ChartCard title="Calories Burned" subtitle="This week">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={caloriesData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <YAxis tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Bar dataKey="burned" fill="hsl(var(--secondary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <div className="rounded-lg bg-card shadow-card overflow-auto">
        <div className="p-4 border-b border-border">
          <h3 className="font-display font-semibold text-foreground">Recent Workouts</h3>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border">
            {["Date", "Type", "Duration", "Calories", "Distance"].map((h) => (
              <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {activityLogs.map((log) => (
              <tr key={log.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3 text-foreground">{log.date}</td>
                <td className="px-4 py-3"><span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">{log.type}</span></td>
                <td className="px-4 py-3 font-mono tabular-nums">{log.duration} min</td>
                <td className="px-4 py-3 font-mono tabular-nums">{log.calories} kcal</td>
                <td className="px-4 py-3 font-mono tabular-nums">{log.distance > 0 ? `${log.distance} km` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Activity Modal */}
      {typeof document !== 'undefined' && showModal && createPortal(
        <AnimatePresence>
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-foreground/50" onClick={() => setShowModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-card-hover">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-foreground">Add Activity</h3>
                  <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
                </div>
                <form onSubmit={handleAdd} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Activity Type<span className="text-primary ml-0.5">*</span></label>
                    <Select value={form.type} onValueChange={(val) => setForm({ ...form, type: val })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Running">Running</SelectItem>
                        <SelectItem value="Cycling">Cycling</SelectItem>
                        <SelectItem value="Swimming">Swimming</SelectItem>
                        <SelectItem value="Walking">Walking</SelectItem>
                        <SelectItem value="Gym">Gym</SelectItem>
                        <SelectItem value="Yoga">Yoga</SelectItem>
                        <SelectItem value="Sports">Sports</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Intensity Level<span className="text-primary ml-0.5">*</span></label>
                    <Select value={form.intensity} onValueChange={(val) => setForm({ ...form, intensity: val })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="moderate">Moderate</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="very_high">Very High</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {[
                    { label: "Activity Name", key: "title", isText: true },
                    { label: "Duration (minutes)", key: "duration", isText: false },
                    { label: "Calories Burned", key: "calories", isText: false },
                    { label: "Distance (km) - Optional", key: "distance", isText: false },
                    { label: "Steps - Optional", key: "steps", isText: false },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="mb-1 block text-sm font-medium text-foreground">{f.label}{!f.label.includes("Optional") && <span className="text-primary ml-0.5">*</span>}</label>
                      <input 
                        type="text" 
                        inputMode={f.isText ? "text" : "decimal"}
                        value={(form as Record<string, string>)[f.key]} 
                        onChange={(e) => {
                          const val = e.target.value;
                          if (f.isText || val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                            setForm({ ...form, [f.key]: val });
                          }
                        }} 
                        className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                        required={!f.label.includes("Optional")}
                      />
                    </div>
                  ))}
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Notes (Optional)</label>
                    <textarea 
                      value={form.notes} 
                      onChange={(e) => setForm({ ...form, notes: e.target.value })} 
                      className="min-h-20 w-full rounded-md border border-input bg-muted/50 px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
                      placeholder="Add any additional notes..."
                    />
                  </div>
                  <button type="submit" disabled={isPending} className="h-10 w-full rounded-md bg-primary font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">
                    {isPending ? "Adding..." : "Add Activity"}
                  </button>
                </form>
              </div>
            </motion.div>
          </>
        </AnimatePresence>,
        document.body
      )}
    </div>
  );
}
