import { getAuthUser } from "@/lib/supabase/actions/profile";
import { redirect } from "next/navigation";
import { ForgotPasswordForm } from "./ForgotPasswordForm";

export default async function ForgotPasswordPage() {
  // Server-side auth check - redirect if already authenticated
  const user = await getAuthUser();
  
  if (user) {
    redirect('/');
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-background to-primary/5 px-4">
      <ForgotPasswordForm />
    </div>
  );
}
