import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/authorization";

export async function POST(request: Request) {
  const { supabase, error: authError } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: authError }, { status: 401 });
  const body = await request.json().catch(() => null) as { productId?: string; size?: string; change?: number } | null;
  if (!body?.productId || !body.size || !Number.isInteger(body.change) || !body.change || Math.abs(body.change) > 10000) return NextResponse.json({ error: "Stock adjustment is invalid." }, { status: 400 });
  const { data: variant, error: lookupError } = await supabase.from("product_variants").select("id").eq("product_id", body.productId).eq("size", body.size).limit(1).maybeSingle();
  if (lookupError || !variant) return NextResponse.json({ error: "That product size is not in the live inventory." }, { status: 404 });
  const { data, error } = await supabase.rpc("adjust_variant_stock", { p_variant_id: variant.id, p_change: body.change, p_reason: "manual_adjustment", p_note: "Adjusted from the WISHE CLOSET studio" });
  if (error) return NextResponse.json({ error: error.message.includes("negative") ? "Stock cannot be reduced below zero." : "Could not adjust stock." }, { status: 400 });
  return NextResponse.json({ stock: data });
}