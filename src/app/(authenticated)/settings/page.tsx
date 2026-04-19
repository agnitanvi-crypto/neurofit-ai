import { getProfile, getAuthUser } from "@/lib/supabase/actions/profile";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SettingsContent } from "./SettingsContent";

export default async function SettingsPage() {
  // Fast auth check
  const user = await getAuthUser();
  
  if (!user) {
    redirect('/login');
  }

  // Fetch profile data
  const profile = await getProfile();

  if (!profile) {
    redirect('/login');
  }

  // Create client for user email (not in profile table)
  const supabase = await createClient();
  const { data: { user: authUser } } = await supabase.auth.getUser();

  // Prepare profile data for the form
  const initialProfile = {
    name: profile.name || authUser?.email?.split('@')[0] || '',
    email: authUser?.email || '',
    dateOfBirth: profile.date_of_birth || '',
    gender: (profile.gender as 'Male' | 'Female' | 'Other' | null) || null,
    age: profile.age,
    height_cm: profile.height_cm,
    weight_kg: profile.weight_kg,
  };

  return <SettingsContent initialProfile={initialProfile} />;
}
