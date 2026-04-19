"use client";

import { useState, useTransition, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X } from "lucide-react";
import { ChartCard } from "@/components/ChartCard";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts";
import { addMeal } from "@/lib/supabase/actions/nutrition";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const COLORS = ["hsl(175, 84%, 32%)", "hsl(38, 92%, 50%)", "hsl(0, 84%, 60%)", "hsl(160, 84%, 39%)"];

interface NutritionContentProps {
  totalCalories: number;
  macroBreakdown: {
    protein: number;
    carbs: number;
    fats: number;
    fiber: number;
  };
  todayMeals: Array<{
    id: string;
    type: string;
    name: string;
    calories: number;
    protein: number;
    carbs: number;
    fats: number;
  }>;
}

export function NutritionContent({
  totalCalories,
  macroBreakdown,
  todayMeals,
}: NutritionContentProps) {
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ type: "Breakfast", name: "", calories: "", protein: "", carbs: "", fats: "", fiber: "", notes: "" });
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

  const pieData = [
    { name: "Protein", value: macroBreakdown.protein },
    { name: "Carbs", value: macroBreakdown.carbs },
    { name: "Fats", value: macroBreakdown.fats },
    { name: "Fiber", value: macroBreakdown.fiber },
  ];

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    
    startTransition(async () => {
      try {
        await addMeal({
          type: form.type,
          name: form.name,
          calories: Number(form.calories),
          protein: Number(form.protein),
          carbs: Number(form.carbs),
          fats: Number(form.fats),
          fiber: Number(form.fiber),
          notes: form.notes || undefined
        });
        
        toast.success("Meal added successfully!");
        setShowModal(false);
        setForm({ type: "Breakfast", name: "", calories: "", protein: "", carbs: "", fats: "", fiber: "", notes: "" });
        router.refresh();
      } catch (error) {
        toast.error("Failed to add meal");
        console.error(error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Nutrition</h1>
          <p className="text-muted-foreground">Track your meals and macronutrients</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
          <Plus className="h-4 w-4" /> Add Meal
        </button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-lg bg-card p-6 shadow-card">
          <p className="text-sm font-medium text-muted-foreground">Today&apos;s Calories</p>
          <p className="text-3xl font-display font-bold text-foreground tabular-nums mt-1">{totalCalories}</p>
          <p className="text-xs text-muted-foreground">kcal consumed</p>
        </div>

        <ChartCard title="Macro Breakdown" className="lg:col-span-2">
          <div className="flex items-center gap-8">
            <ResponsiveContainer width={160} height={160}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" strokeWidth={0}>
                  {pieData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="space-y-2">
              {pieData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-2 text-sm">
                  <div className="h-3 w-3 rounded-full" style={{ backgroundColor: COLORS[i] }} />
                  <span className="text-muted-foreground">{d.name}:</span>
                  <span className="font-mono font-medium text-foreground tabular-nums">{d.value}g</span>
                </div>
              ))}
            </div>
          </div>
        </ChartCard>
      </div>

      <div className="rounded-lg bg-card shadow-card overflow-auto">
        <div className="p-4 border-b border-border"><h3 className="font-display font-semibold text-foreground">Today&apos;s Meals</h3></div>
        <table className="w-full text-sm">
          <thead><tr className="border-b border-border">
            {["Meal", "Name", "Calories", "Protein", "Carbs", "Fats"].map((h) => (
              <th key={h} className="px-4 py-3 text-left font-medium text-muted-foreground">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {todayMeals.map((m) => (
              <tr key={m.id} className="border-b border-border last:border-0 hover:bg-muted/50 transition-colors">
                <td className="px-4 py-3"><span className="rounded-full bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent">{m.type}</span></td>
                <td className="px-4 py-3 text-foreground">{m.name}</td>
                <td className="px-4 py-3 font-mono tabular-nums">{m.calories}</td>
                <td className="px-4 py-3 font-mono tabular-nums">{m.protein}g</td>
                <td className="px-4 py-3 font-mono tabular-nums">{m.carbs}g</td>
                <td className="px-4 py-3 font-mono tabular-nums">{m.fats}g</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {typeof document !== 'undefined' && showModal && createPortal(
        <AnimatePresence>
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-foreground/50" onClick={() => setShowModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-card-hover">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-foreground">Add Meal</h3>
                  <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
                </div>
                <form onSubmit={handleAdd} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Meal Type<span className="text-primary ml-0.5">*</span></label>
                    <Select value={form.type} onValueChange={(val) => setForm({ ...form, type: val })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Breakfast">Breakfast</SelectItem>
                        <SelectItem value="Lunch">Lunch</SelectItem>
                        <SelectItem value="Dinner">Dinner</SelectItem>
                        <SelectItem value="Snack">Snack</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  {[
                    { label: "Food Name", key: "name", isText: true },
                    { label: "Calories", key: "calories", isText: false },
                    { label: "Protein (g)", key: "protein", isText: false },
                    { label: "Carbs (g)", key: "carbs", isText: false },
                    { label: "Fats (g)", key: "fats", isText: false },                    { label: "Fiber (g)", key: "fiber", isText: false },                  ].map((f) => (
                    <div key={f.key}>
                      <label className="mb-1 block text-sm font-medium text-foreground">{f.label}<span className="text-primary ml-0.5">*</span></label>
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
                        required 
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
                    {isPending ? "Adding..." : "Add Meal"}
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
