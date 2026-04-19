import { getAuthUser } from "@/lib/supabase/actions/profile";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  // Server-side auth check - redirect if already authenticated
  const user = await getAuthUser();
  
  if (user) {
    redirect('/');
  }

  return <LoginForm />;
}
