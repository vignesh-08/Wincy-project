import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const slugify = (value: string) => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ categories: [] });
  const { data, error } = await supabase.from("categories").select("id,name,slug,image_url,display_order,is_active").order("display_order");
  if (error) return NextResponse.json({ error: "Could not load categories." }, { status: 500 });
  return NextResponse.json({ categories: data ?? [] });
}

export async function PUT(request: Request) {
  const { supabase, error: authError } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: authError }, { status: 401 });
  const body: unknown = await request.json().catch(() => null);
  if (!Array.isArray(body) || body.some((name) => typeof name !== "string" || !name.trim() || name.length > 100)) return NextResponse.json({ error: "Category names are invalid." }, { status: 400 });
  const names = [...new Set((body as string[]).map((name) => name.trim()))];
  const rows = names.map((name, index) => ({ name, slug: slugify(name), display_order: index, is_active: true }));
  if (rows.length) {
    const { error } = await supabase.from("categories").upsert(rows, { onConflict: "slug" });
    if (error) return NextResponse.json({ error: "Could not save categories." }, { status: 500 });
  }
  const { data: existing } = await supabase.from("categories").select("id,name");
  const remove = (existing ?? []).filter((category) => !names.includes(category.name)).map((category) => category.id);
  if (remove.length) await supabase.from("categories").delete().in("id", remove);
  return NextResponse.json({ categories: rows });
}