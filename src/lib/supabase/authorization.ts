import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function getAdminClient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { supabase: null, error: "Supabase is not configured." } as const;
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return { supabase: null, error: "Sign in is required." } as const;
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profile?.role !== "admin") return { supabase: null, error: "Administrator access is required." } as const;
  return { supabase, error: null } as const;
}