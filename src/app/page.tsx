import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ChatApp } from "@/components/ChatApp";
import { SetupNotice } from "@/components/SetupNotice";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";
import { createServerDbClient, PUBLIC_PROFILE_COLUMNS } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Profile } from "@/types/chat";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  if (!isSupabaseConfigured()) {
    return <SetupNotice />;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  if (!session) {
    redirect("/login");
  }

  const supabase = createServerDbClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select(PUBLIC_PROFILE_COLUMNS)
    .eq("id", session.userId)
    .maybeSingle();

  if (!profile) {
    redirect("/login");
  }

  return <ChatApp initialUser={profile as Profile} />;
}
