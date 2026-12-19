import { redirect } from "next/navigation";
import { ChatApp } from "@/components/ChatApp";
import { SetupNotice } from "@/components/SetupNotice";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/chat";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  const initialUser: Profile = (profile as Profile | null) ?? {
    id: user.id,
    email: user.email ?? "",
    username: (user.user_metadata?.username as string | undefined) ?? user.email?.split("@")[0] ?? "user",
    full_name: (user.user_metadata?.full_name as string | undefined) ?? user.email?.split("@")[0] ?? "Pengguna",
    avatar_url: (user.user_metadata?.avatar_url as string | undefined) ?? null,
    bio: null,
    created_at: new Date().toISOString(),
  };

  return <ChatApp initialUser={initialUser} />;
}
