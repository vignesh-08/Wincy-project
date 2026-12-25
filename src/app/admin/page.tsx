import { redirect } from "next/navigation";
import AdminWorkspace from "@/components/admin-workspace";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase && process.env.NODE_ENV === "production") return <main className="admin-setup-required"><h1>Studio setup needed</h1><p>Configure Supabase environment variables before using the production admin.</p></main>;
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) redirect("/admin/login");
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).maybeSingle();
    if (profile?.role !== "admin") redirect("/admin/login?error=not-authorized");
  }
  return <AdminWorkspace demoMode={!supabase} />;
}