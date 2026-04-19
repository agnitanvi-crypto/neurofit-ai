"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { updateProfile } from "@/lib/supabase/actions/profile";
import { updatePassword } from "@/lib/supabase/actions/auth";
import { useRouter } from "next/navigation";
import { Bell, ChevronRight } from "lucide-react";
import Link from "next/link";

interface SettingsContentProps {
  initialProfile: {
    name: string;
    email: string;
    dateOfBirth: string;
    gender: 'Male' | 'Female' | 'Other' | null;
    age?: number | null;
    height_cm?: number | null;
    weight_kg?: number | null;
  };
}

export function SettingsContent({ initialProfile }: SettingsContentProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [passwords, setPasswords] = useState({ newPass: "", confirm: "" });
  const [isPending, startTransition] = useTransition();
  const [isPasswordPending, startPasswordTransition] = useTransition();
  const router = useRouter();

  const calculateAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return 0;
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    return age;
  };

  const handleProfileSave = (e: React.FormEvent) => {
    e.preventDefault();
    
    startTransition(async () => {
      try {
        const age = profile.dateOfBirth ? calculateAge(profile.dateOfBirth) : profile.age;

        await updateProfile({
          name: profile.name,
          gender: profile.gender as 'Male' | 'Female' | 'Other' | null,
          age: age || null,
          height_cm: profile.height_cm || null,
          weight_kg: profile.weight_kg || null,
        });
        
        toast.success("Profile updated successfully");
        router.refresh();
      } catch (error) {
        toast.error("Failed to update profile");
        console.error(error);
      }
    });
  };

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (passwords.newPass !== passwords.confirm) {
      toast.error("Passwords don't match");
      return;
    }

    if (passwords.newPass.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }

    startPasswordTransition(async () => {
      const result = await updatePassword(passwords.newPass);
      
      if (result.success) {
        toast.success("Password changed successfully");
        setPasswords({ newPass: "", confirm: "" });
      } else {
        toast.error(result.error || "Failed to change password");
      }
    });
  };

  const age = profile.dateOfBirth ? calculateAge(profile.dateOfBirth) : (profile.age || 0);

  return (
    <div className="space-y-6 max-w-2xl">
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-muted-foreground">Manage your account and preferences</p>
      </motion.div>

      {/* Quick Settings Links */}
      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Link href="/settings/reminders" className="block">
          <div className="rounded-lg bg-card p-4 shadow-card hover:shadow-card-hover transition-shadow cursor-pointer border border-border/50 hover:border-primary/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-primary/10">
                  <Bell className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">Reminder Settings</h3>
                  <p className="text-sm text-muted-foreground">Configure workout, medication, and health reminders</p>
                </div>
              </div>
              <ChevronRight className="h-5 w-5 text-muted-foreground" />
            </div>
          </div>
        </Link>
      </motion.div>

      <div className="rounded-lg bg-card p-6 shadow-card">
        <h3 className="font-display font-semibold text-foreground mb-4">Profile Information</h3>
        <form onSubmit={handleProfileSave} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Name</label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Email</label>
              <input
                type="email"
                value={profile.email}
                disabled
                className="h-10 w-full rounded-md border border-input bg-muted/30 px-3 text-sm text-muted-foreground outline-none cursor-not-allowed"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Date of Birth</label>
              <input
                type="date"
                value={profile.dateOfBirth}
                onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
                className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Gender</label>
              <select
                value={profile.gender || ''}
                onChange={(e) => setProfile({ ...profile, gender: e.target.value as 'Male' | 'Female' | 'Other' | null })}
                className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              >
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
                <option>Prefer not to say</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Height (cm)</label>
              <input
                type="text"
                inputMode="decimal"
                value={profile.height_cm || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                    setProfile({ ...profile, height_cm: val ? Number(val) : undefined });
                  }
                }}
                className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
                placeholder="e.g., 175"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-foreground">Weight (kg)</label>
              <input
                type="text"
                inputMode="decimal"
                value={profile.weight_kg || ""}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '' || (!isNaN(Number(val)) && Number(val) >= 0)) {
                    setProfile({ ...profile, weight_kg: val ? Number(val) : undefined });
                  }
                }}
                className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
                placeholder="e.g., 70"
              />
            </div>
          </div>
          {age > 0 && (
            <div className="text-sm text-muted-foreground">
              Age: {age} years old
            </div>
          )}
          <button type="submit" disabled={isPending} className="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">
            {isPending ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>

      <div className="rounded-lg bg-card p-6 shadow-card">
        <h3 className="font-display font-semibold text-foreground mb-4">Change Password</h3>
        <form onSubmit={handlePasswordChange} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">New Password<span className="text-primary ml-0.5">*</span></label>
            <input
              type="password"
              value={passwords.newPass}
              onChange={(e) => setPasswords({ ...passwords, newPass: e.target.value })}
              className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              required
              minLength={6}
              placeholder="At least 6 characters"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-foreground">Confirm New Password<span className="text-primary ml-0.5">*</span></label>
            <input
              type="password"
              value={passwords.confirm}
              onChange={(e) => setPasswords({ ...passwords, confirm: e.target.value })}
              className="h-10 w-full rounded-md border border-input bg-muted/50 px-3 text-sm text-foreground outline-none ring-ring focus:ring-2"
              required
              minLength={6}
            />
          </div>
          <button type="submit" disabled={isPasswordPending} className="rounded-md bg-primary px-6 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50">
            {isPasswordPending ? "Changing..." : "Change Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
