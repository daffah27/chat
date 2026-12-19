import { AuthForm } from "@/components/AuthForm";
import { SetupNotice } from "@/components/SetupNotice";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function RegisterPage() {
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  return <AuthForm mode="register" />;
}
