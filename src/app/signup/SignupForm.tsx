"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Brain } from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { sendSignupConfirmationEmail } from "@/lib/supabase/actions/auth";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function SignupForm() {
  const [form, setForm] = useState({ 
    name: "", 
    email: "", 
    password: "", 
    dateOfBirth: "",
    age: 25, 
    gender: "Male",
    heightCm: "",
    weightKg: ""
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { signup } = useAuth();
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    
    const result = await signup(form);
    
    if (result.success) {
      // Send confirmation email via Resend
      try {
        await sendSignupConfirmationEmail(form.email);
        
        // Show success toast
        toast.success("Account created successfully!", {
          description: "Please check your email to confirm your account before logging in.",
          duration: 6000,
        });
        
        // Redirect to login with message
        router.push("/login?registered=true");
      } catch (emailError) {
        console.error("Failed to send confirmation email:", emailError);
        toast.error("Account created but failed to send confirmation email", {
          description: "Please contact support for assistance.",
        });
        setLoading(false);
      }
    } else {
      setError(result.error || "Failed to create account");
      toast.error("Failed to create account", {
        description: result.error,
      });
      setLoading(false);
    }
  };

  const update = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md rounded-lg bg-card p-8 shadow-card"
      >
        <div className="mb-8 flex flex-col items-center gap-2">
          <div className="rounded-xl bg-primary/10 p-3"><Brain className="h-8 w-8 text-primary" /></div>
          <h1 className="font-display text-2xl font-bold text-foreground">Create account</h1>
          <p className="text-sm text-muted-foreground">Start your health journey</p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          {[
            { label: "Name", key: "name", type: "text", placeholder: "John Doe" },
            { label: "Email", key: "email", type: "email", placeholder: "john@example.com" },
            { label: "Password", key: "password", type: "password", placeholder: "••••••••" },
          ].map((f) => (
            <div key={f.key}>
              <label className="mb-1.5 block text-sm font-medium text-foreground">{f.label}<span className="text-primary ml-0.5">*</span></label>
              <input
                type={f.type}
                value={(form as Record<string, string | number>)[f.key]}
                onChange={(e) => update(f.key, e.target.value)}
                placeholder={f.placeholder}
                className="h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2 transition-shadow"
                required
              />
            </div>
          ))}
          
          {/* Date of Birth */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Date of Birth<span className="text-primary ml-0.5">*</span></label>
            <input
              type="date"
              value={form.dateOfBirth}
              onChange={(e) => update("dateOfBirth", e.target.value)}
              className="h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Age<span className="text-primary ml-0.5">*</span></label>
              <input 
                type="number" 
                min="1"
                max="150"
                value={form.age} 
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0 && Number(val) <= 150)) {
                    update("age", val === '' ? 0 : Number(val));
                  }
                }} 
                className="h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2" 
                required 
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Gender<span className="text-primary ml-0.5">*</span></label>
              <Select value={form.gender} onValueChange={(val) => update("gender", val)}>
                <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Height and Weight */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Height (cm)<span className="text-primary ml-0.5">*</span></label>
              <input
                type="number"
                step="0.1"
                min="50"
                max="250"
                value={form.heightCm}
                onChange={(e) => update("heightCm", e.target.value)}
                placeholder="175.5"
                className="h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
                required
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Weight (kg)<span className="text-primary ml-0.5">*</span></label>
              <input
                type="number"
                step="0.1"
                min="20"
                max="300"
                value={form.weightKg}
                onChange={(e) => update("weightKg", e.target.value)}
                placeholder="75.0"
                className="h-11 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
                required
              />
            </div>
          </div>
          {error && (
            <div className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={loading}
            className="h-11 w-full rounded-md bg-primary font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? "Creating account..." : "Create Account"}
          </button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account? <Link href="/login" className="font-medium text-primary hover:underline">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
