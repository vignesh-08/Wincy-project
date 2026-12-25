import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/authorization";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, error } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error }, { status: 401 });
  const { id } = await params;
  const body = await request.json().catch(() => null) as { status?: string } | null;
  const valid = ["Pending", "Confirmed", "Shipped", "Completed"];
  if (!body?.status || !valid.includes(body.status)) return NextResponse.json({ error: "Inquiry status is invalid." }, { status: 400 });
  const status = body.status.toLowerCase();
  const { error: updateError } = await supabase.from("order_inquiries").update({ status, is_confirmed_purchase: ["confirmed", "shipped", "completed"].includes(status) }).eq("reference", id);
  if (updateError) return NextResponse.json({ error: "Could not update inquiry status." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, error } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error }, { status: 401 });
  const { id } = await params;
  const { error: deleteError } = await supabase.from("order_inquiries").delete().eq("reference", id);
  if (deleteError) return NextResponse.json({ error: "Could not delete inquiry." }, { status: 500 });
  return NextResponse.json({ ok: true });
}