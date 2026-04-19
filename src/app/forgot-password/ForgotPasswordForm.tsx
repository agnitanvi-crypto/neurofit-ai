"use client";

import { useState, useTransition } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, ArrowLeft, Check } from "lucide-react";
import Link from "next/link";
import { sendPasswordResetWithResend } from "@/lib/supabase/actions/auth";
import { toast } from "sonner";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    startTransition(async () => {
      try {
        await sendPasswordResetWithResend(email);
        setSent(true);
        toast.success("Password reset email sent!", {
          description: "Check your email for the magic link to reset your password.",
        });
      } catch (error) {
        toast.error("Failed to send reset email", {
          description: "Please try again or contact support if the problem persists.",
        });
        console.error(error);
      }
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="w-full max-w-md"
    >
      <div className="rounded-lg bg-card p-8 shadow-card-hover">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
            <Mail className="h-8 w-8 text-primary" />
          </div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Reset Password
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {sent 
              ? "We've sent you a magic link to reset your password"
              : "Enter your email and we'll send you a magic link"}
          </p>
        </div>

        <AnimatePresence mode="wait">
          {!sent ? (
            <motion.form
              key="form"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSubmit}
              className="space-y-4"
            >
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-foreground">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="h-11 w-full rounded-md border border-input bg-muted/50 px-4 text-sm text-foreground outline-none ring-ring transition-shadow focus:ring-2"
                  required
                  disabled={isPending}
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="h-11 w-full rounded-md bg-primary font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isPending ? "Sending..." : "Send Magic Link"}
              </button>

              <Link
                href="/login"
                className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </Link>
            </motion.form>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="rounded-lg bg-primary/10 p-4 text-center">
                <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                  <Check className="h-6 w-6 text-primary" />
                </div>
                <p className="text-sm text-foreground">
                  Check your inbox at <span className="font-medium">{email}</span>
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Click the link in the email to reset your password. The link expires in 1 hour.
                </p>
              </div>

              <div className="space-y-2 text-center text-sm">
                <p className="text-muted-foreground">Didn&apos;t receive the email?</p>
                <button
                  onClick={() => setSent(false)}
                  className="font-medium text-primary hover:underline"
                >
                  Try again
                </button>
              </div>

              <Link
                href="/login"
                className="flex items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to login
              </Link>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <p className="mt-6 text-center text-xs text-muted-foreground">
        NeuroFit AI - Your AI-powered health companion
      </p>
    </motion.div>
  );
}
