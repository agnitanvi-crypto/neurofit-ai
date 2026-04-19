"use client";

import { useState, useTransition, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X } from "lucide-react";
import { ChartCard } from "@/components/ChartCard";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { addHealthMetric } from "@/lib/supabase/actions/health-metrics";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";

interface HealthMetricsContentProps {
  initialData: any[];
}

export function HealthMetricsContent({ initialData }: HealthMetricsContentProps) {
  const [data, setData] = useState(initialData);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ weight: "", heartRate: "", systolic: "", diastolic: "", sugar: "" });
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
        await addHealthMetric({
          weight: Number(form.weight),
          heartRate: Number(form.heartRate),
          systolic: Number(form.systolic),
          diastolic: Number(form.diastolic),
          sugar: Number(form.sugar)
        });
        
        toast.success("Health metrics added successfully!");
        setShowModal(false);
        setForm({ weight: "", heartRate: "", systolic: "", diastolic: "", sugar: "" });
        router.refresh();
      } catch (error) {
        toast.error("Failed to add health metrics");
        console.error(error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Health Metrics</h1>
          <p className="text-muted-foreground">Track your vital signs over time</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
          <Plus className="h-4 w-4" /> Add Record
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {[
          { key: "heartRate" as const, title: "Heart Rate", unit: "bpm", color: "hsl(var(--destructive))" },
          { key: "weight" as const, title: "Weight", unit: "kg", color: "hsl(var(--primary))" },
          { key: "sugar" as const, title: "Blood Sugar", unit: "mg/dL", color: "hsl(var(--accent))" },
        ].map((chart) => (
          <ChartCard key={chart.key} title={chart.title} subtitle={`Trend (${chart.unit})`}>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={data}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Line type="monotone" dataKey={chart.key} stroke={chart.color} strokeWidth={2} dot={{ r: 3 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        ))}
        
        {/* Blood Pressure Chart */}
        <ChartCard title="Blood Pressure" subtitle="Trend (mmHg)">
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
              <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} tickFormatter={(v) => v.slice(5)} />
              <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} />
              <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
              <Line type="monotone" dataKey="systolic" stroke="hsl(0, 84%, 60%)" strokeWidth={2} dot={{ r: 3 }} name="Systolic" connectNulls />
              <Line type="monotone" dataKey="diastolic" stroke="hsl(175, 84%, 32%)" strokeWidth={2} dot={{ r: 3 }} name="Diastolic" connectNulls />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* Table */}
      <div className="rounded-lg bg-card shadow-card overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              {["Date", "Weight (kg)", "Heart Rate", "BP (mmHg)", "Sugar (mg/dL)"].map((h) => (
                <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...data].reverse().map((row, i) => (
              <tr key={i} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3 text-foreground">{row.date || 'N/A'}</td>
                <td className="px-4 py-3 font-mono tabular-nums">{row.weight || '—'}</td>
                <td className="px-4 py-3 font-mono tabular-nums">{row.heartRate ? `${row.heartRate} bpm` : '—'}</td>
                <td className="px-4 py-3 font-mono tabular-nums">{row.systolic && row.diastolic ? `${row.systolic}/${row.diastolic}` : '—'}</td>
                <td className="px-4 py-3 font-mono tabular-nums">{row.sugar || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {typeof document !== 'undefined' && showModal && createPortal(
        <AnimatePresence>
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-foreground/50" onClick={() => setShowModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-card-hover">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-foreground">Add Health Record</h3>
                  <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
                </div>
                <form onSubmit={handleAdd} className="space-y-3">
                  {[
                    { label: "Weight (kg)", key: "weight" },
                    { label: "Heart Rate (bpm)", key: "heartRate" },
                    { label: "Blood Pressure - Systolic (mmHg)", key: "systolic" },
                    { label: "Blood Pressure - Diastolic (mmHg)", key: "diastolic" },
                    { label: "Blood Sugar (mg/dL)", key: "sugar" },
                  ].map((f) => (
                    <div key={f.key}>
                      <label className="mb-1 block text-sm font-medium text-foreground">{f.label}<span className="text-primary ml-0.5">*</span></label>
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
                        required 
                      />
                    </div>
                  ))}
                  <button type="submit" disabled={isPending} className="h-10 w-full rounded-md bg-primary font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">
                    {isPending ? "Saving..." : "Save Record"}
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
