"use client";

import { useState, useTransition, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Moon, TrendingUp, Plus, X } from "lucide-react";
import { StatCard } from "@/components/StatCard";
import { ChartCard } from "@/components/ChartCard";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { addSleep } from "@/lib/supabase/actions/sleep";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";

interface SleepContentProps {
  lastNightHours: number;
  lastNightQuality: number;
  avgDuration: string;
  avgQuality: number;
  bestNightHours: number;
  bestNightQuality: number;
  sleepData: Array<{
    date: string;
    hours: number;
    quality: number;
  }>;
}

export function SleepContent({
  lastNightHours,
  lastNightQuality,
  avgDuration,
  avgQuality,
  bestNightHours,
  bestNightQuality,
  sleepData,
}: SleepContentProps) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ 
    sleepStart: "", 
    sleepEnd: "", 
    quality: "75",
    deepSleep: "",
    remSleep: "",
    lightSleep: "",
    awakeTime: "",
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
        await addSleep({
          sleepStart: form.sleepStart,
          sleepEnd: form.sleepEnd,
          quality: Number(form.quality),
          deepSleep: form.deepSleep ? Number(form.deepSleep) : undefined,
          remSleep: form.remSleep ? Number(form.remSleep) : undefined,
          lightSleep: form.lightSleep ? Number(form.lightSleep) : undefined,
          awakeTime: form.awakeTime ? Number(form.awakeTime) : undefined,
          notes: form.notes || undefined
        });
        
        toast.success("Sleep record added successfully!");
        setShowModal(false);
        setForm({ sleepStart: "", sleepEnd: "", quality: "75", deepSleep: "", remSleep: "", lightSleep: "", awakeTime: "", notes: "" });
        router.refresh();
      } catch (error) {
        toast.error("Failed to add sleep record");
        console.error(error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Sleep</h1>
          <p className="text-muted-foreground">Monitor your sleep patterns and quality</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
          <Plus className="h-4 w-4" /> Add Sleep
        </button>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Last Night" value={`${lastNightHours}h`} subtitle={`Quality: ${lastNightQuality}%`} icon={<Moon className="h-5 w-5" />} />
        <StatCard title="Avg Duration" value={`${avgDuration}h`} subtitle="This week" icon={<Moon className="h-5 w-5" />} />
        <StatCard title="Avg Quality" value={`${avgQuality}%`} subtitle="This week" icon={<TrendingUp className="h-5 w-5" />} />
        <StatCard title="Best Night" value={`${bestNightHours}h`} subtitle={`Quality: ${bestNightQuality}%`} icon={<Moon className="h-5 w-5" />} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <ChartCard title="Sleep Duration" subtitle="Hours per night">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={sleepData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => v.slice(5)} />
              <YAxis domain={[0, 10]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Bar dataKey="hours" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Sleep Quality" subtitle="Weekly trend (%)">
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={sleepData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => v.slice(5)} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Line type="monotone" dataKey="quality" stroke="hsl(var(--secondary))" strokeWidth={2.5} dot={{ r: 4, fill: "hsl(var(--secondary))" }} connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Add Sleep Modal */}
      {typeof document !== 'undefined' && showModal && createPortal(
        <AnimatePresence>
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-foreground/50" onClick={() => setShowModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-card-hover">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-foreground">Add Sleep Record</h3>
                  <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
                </div>
                <form onSubmit={handleAdd} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Sleep Start<span className="text-primary ml-0.5">*</span></label>
                    <input 
                      type="datetime-local" 
                      value={form.sleepStart} 
                      onChange={(e) => setForm({ ...form, sleepStart: e.target.value })} 
                      className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Sleep End<span className="text-primary ml-0.5">*</span></label>
                    <input 
                      type="datetime-local" 
                      value={form.sleepEnd} 
                      onChange={(e) => setForm({ ...form, sleepEnd: e.target.value })} 
                      className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Sleep Quality (0-100)<span className="text-primary ml-0.5">*</span></label>
                    <input 
                      type="text" 
                      inputMode="decimal"
                      value={form.quality} 
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 100)) {
                          setForm({ ...form, quality: val });
                        }
                      }} 
                      className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                      required 
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { label: "Deep Sleep (hrs)", key: "deepSleep" },
                      { label: "REM Sleep (hrs)", key: "remSleep" },
                      { label: "Light Sleep (hrs)", key: "lightSleep" },
                      { label: "Awake Time (hrs)", key: "awakeTime" },
                    ].map((f) => (
                      <div key={f.key}>
                        <label className="mb-1 block text-sm font-medium text-foreground">{f.label}</label>
                        <input 
                          type="text" 
                          inputMode="decimal"
                          value={(form as Record<string, string>)[f.key]} 
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                              setForm({ ...form, [f.key]: val });
                            }
                          }} 
                          className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
                          placeholder="Optional"
                        />
                      </div>
                    ))}
                  </div>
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
                    {isPending ? "Adding..." : "Add Sleep Record"}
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
