import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET() {
  const admin = await getAdminClient();
  const supabase = admin.supabase ?? await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ settings: {} });
  const { data, error } = await supabase.from("store_settings").select("key,value,is_public");
  if (error) return NextResponse.json({ error: "Could not load store settings." }, { status: 500 });
  return NextResponse.json({ settings: Object.fromEntries((data ?? []).map((item) => [item.key, item.value])) });
}

export async function PUT(request: Request) {
  const { supabase, error: authError } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: authError }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Settings are invalid." }, { status: 400 });
  const input = body as Record<string, unknown>;
  const allowed: Record<string, unknown> = {
    whatsapp: typeof input.whatsapp === "string" ? input.whatsapp.replace(/\D/g, "").slice(0, 15) : undefined,
    announcement: typeof input.announcement === "string" ? input.announcement.slice(0, 240) : undefined,
    low_stock_threshold: Number.isInteger(input.lowStock) ? Math.min(1000, Math.max(1, input.lowStock as number)) : undefined,
    contact_email: typeof input.email === "string" ? input.email.slice(0, 254) : undefined,
    instagram: typeof input.instagram === "string" ? input.instagram.slice(0, 100) : undefined,
    return_policy: typeof input.returnPolicy === "string" ? input.returnPolicy.slice(0, 4000) : undefined,
  };
  const rows = Object.entries(allowed).filter((entry) => entry[1] !== undefined).map(([key, value]) => ({ key, value, is_public: key !== "low_stock_threshold" }));
  const { error } = await supabase.from("store_settings").upsert(rows, { onConflict: "key" });
  if (error) return NextResponse.json({ error: "Could not save store settings." }, { status: 500 });
  return NextResponse.json({ ok: true });
}