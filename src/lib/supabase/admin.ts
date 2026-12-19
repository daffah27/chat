import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

export const PUBLIC_PROFILE_COLUMNS =
  "id, email, username, full_name, avatar_url, bio, created_at";

export function createServerDbClient() {
  const { url, anonKey } = getSupabaseConfig();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return createClient(url, serviceKey || anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
