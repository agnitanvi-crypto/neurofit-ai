import { getAuthUser } from "@/lib/supabase/actions/profile";
import { redirect } from "next/navigation";
import { SignupForm } from "./SignupForm";

export default async function SignupPage() {
  // Server-side auth check - redirect if already authenticated
  const user = await getAuthUser();
  
  if (user) {
    redirect('/');
  }

  return <SignupForm />;
}
