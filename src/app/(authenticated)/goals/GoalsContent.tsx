"use client";

import { useState, useTransition, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Target, Scale, Footprints, Moon, Droplets, Plus, X } from "lucide-react";
import { addGoal, updateGoalTarget } from "@/lib/supabase/actions/goals";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const iconMap: Record<string, React.ReactNode> = {
  scale: <Scale className="h-5 w-5" />,
  footprints: <Footprints className="h-5 w-5" />,
  moon: <Moon className="h-5 w-5" />,
  droplets: <Droplets className="h-5 w-5" />,
};

interface Goal {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  icon: string;
  progress: number;
}

interface GoalsContentProps{
  goals: Goal[];
}

export function GoalsContent({ goals }: GoalsContentProps) {
  const [editing, setEditing] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    type: "Exercise",
    title: "",
    description: "",
    targetValue: "",
    currentValue: "0",
    unit: "",
    targetDate: "",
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

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    
    startTransition(async () => {
      try {
        await addGoal({
          type: form.type,
          title: form.title,
          description: form.description || undefined,
          targetValue: Number(form.targetValue),
          currentValue: Number(form.currentValue),
          unit: form.unit,
          targetDate: form.targetDate,
        });
        
        toast.success("Goal added successfully!");
        setShowModal(false);
        setForm({
          type: "Exercise",
          title: "",
          description: "",
          targetValue: "",
          currentValue: "0",
          unit: "",
          targetDate: "",
        });
        router.refresh();
      } catch (error) {
        toast.error("Failed to add goal");
        console.error(error);
      }
    });
  };

  const updateTarget = async (id: string, target: number) => {
    startTransition(async () => {
      try {
        await updateGoalTarget(id, target);
        toast.success("Goal updated successfully!");
        setEditing(null);
        router.refresh();
      } catch (error) {
        toast.error("Failed to update goal");
        console.error(error);
      }
    });
  };

  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Goals</h1>
          <p className="text-muted-foreground">Set and track your health targets</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity">
          <Plus className="h-4 w-4" /> Add Goal
        </button>
      </motion.div>

      <div className="grid gap-4 sm:grid-cols-2">
        {goals.map((goal) => (
          <motion.div
            key={goal.id}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
            className="rounded-lg bg-card p-6 shadow-card hover:shadow-card-hover transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                  {iconMap[goal.icon] || <Target className="h-5 w-5" />}
                </div>
                <div>
                  <h3 className="font-display font-semibold text-foreground">{goal.title}</h3>
                  <p className="text-sm text-muted-foreground">
                    {goal.current} / {goal.target} {goal.unit}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setEditing(editing === goal.id ? null : goal.id)}
                className="text-xs text-primary hover:underline"
              >
                {editing === goal.id ? "Cancel" : "Edit"}
              </button>
            </div>

            <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.round(goal.progress)}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
                className="h-full rounded-full bg-primary"
              />
            </div>
            <p className="mt-2 text-right text-xs font-mono text-muted-foreground tabular-nums">{Math.round(goal.progress)}%</p>

            {editing === goal.id && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="mt-3 overflow-hidden">
                <div className="flex gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    defaultValue={goal.target}
                    className="h-9 flex-1 rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val !== '' && (isNaN(Number(val)) || Number(val) < 0)) {
                        e.target.value = goal.target.toString();
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        const val = (e.target as HTMLInputElement).value;
                        if (!isNaN(Number(val)) && Number(val) >= 0) {
                          updateTarget(goal.id, Number(val));
                        }
                      }
                    }}
                  />
                  <button
                    onClick={(e) => {
                      const input = (e.target as HTMLElement).previousElementSibling as HTMLInputElement;
                      const val = input.value;
                      if (!isNaN(Number(val)) && Number(val) >= 0) {
                        updateTarget(goal.id, Number(val));
                      }
                    }}
                    className="rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    Save
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Add Goal Modal */}
      {typeof document !== 'undefined' && showModal && createPortal(
        <AnimatePresence>
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-foreground/50" onClick={() => setShowModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-card-hover max-h-[90vh] overflow-y-auto">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-display font-semibold text-foreground">Add New Goal</h3>
                  <button onClick={() => setShowModal(false)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
                </div>
                <form onSubmit={handleAddGoal} className="space-y-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Goal Type<span className="text-primary ml-0.5">*</span></label>
                    <Select value={form.type} onValueChange={(val) => setForm({ ...form, type: val })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Exercise">Exercise</SelectItem>
                        <SelectItem value="Weight Loss">Weight Loss</SelectItem>
                        <SelectItem value="Weight Gain">Weight Gain</SelectItem>
                        <SelectItem value="Nutrition">Nutrition</SelectItem>
                        <SelectItem value="Sleep">Sleep</SelectItem>
                        <SelectItem value="Hydration">Hydration</SelectItem>
                        <SelectItem value="Custom">Custom</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Goal Title<span className="text-primary ml-0.5">*</span></label>
                    <input 
                      type="text" 
                      value={form.title} 
                      onChange={(e) => setForm({ ...form, title: e.target.value })} 
                      placeholder="e.g., Run 5km daily"
                      className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Description</label>
                    <textarea 
                      value={form.description} 
                      onChange={(e) => setForm({ ...form, description: e.target.value })} 
                      placeholder="Optional notes about your goal..."
                      className="min-h-20 w-full rounded-md border border-input bg-muted/50 px-3 py-2 text-sm text-foreground outline-none ring-ring focus:ring-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-sm font-medium text-foreground">Current Value<span className="text-primary ml-0.5">*</span></label>
                      <input 
                        type="text" 
                        inputMode="decimal"
                        value={form.currentValue} 
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                            setForm({ ...form, currentValue: val });
                          }
                        }} 
                        className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                        required 
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-foreground">Target Value<span className="text-primary ml-0.5">*</span></label>
                      <input 
                        type="text" 
                        inputMode="decimal"
                        value={form.targetValue} 
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                            setForm({ ...form, targetValue: val });
                          }
                        }} 
                        className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                        required 
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Unit<span className="text-primary ml-0.5">*</span></label>
                    <input 
                      type="text" 
                      value={form.unit} 
                      onChange={(e) => setForm({ ...form, unit: e.target.value })} 
                      placeholder="e.g., km, kg, hours"
                      className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                      required 
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-foreground">Target Date<span className="text-primary ml-0.5">*</span></label>
                    <input 
                      type="date" 
                      value={form.targetDate} 
                      onChange={(e) => setForm({ ...form, targetDate: e.target.value })} 
                      className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                      required 
                    />
                  </div>
                  <button type="submit" disabled={isPending} className="h-10 w-full rounded-md bg-primary font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">
                    {isPending ? "Adding..." : "Add Goal"}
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
