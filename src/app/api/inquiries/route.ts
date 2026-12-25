import { NextResponse } from "next/server";
import { getAdminClient } from "@/lib/supabase/authorization";

export async function GET() {
  const { supabase, error } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error }, { status: 401 });
  const { data, error: queryError } = await supabase.from("order_inquiries").select("*,inquiry_items(*)").order("created_at", { ascending: false });
  if (queryError) return NextResponse.json({ error: "Could not load inquiries." }, { status: 500 });
  const inquiries = (data ?? []).map((row) => {
    const item = row.inquiry_items?.[0];
    return { id: row.reference, databaseId: row.id, customer: row.customer_name, phone: row.customer_phone, item: item?.product_name ?? "Multiple products", size: item?.size ?? "—", quantity: item?.quantity ?? 1, total: row.subtotal, status: row.status[0].toUpperCase() + row.status.slice(1), date: new Date(row.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }), kind: row.source === "manual" ? "Manual entry" : "WhatsApp inquiry" };
  });
  return NextResponse.json({ inquiries });
}

export async function POST(request: Request) {
  const { supabase, error } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error }, { status: 401 });
  const body = await request.json().catch(() => null) as { customer?: string; phone?: string; productId?: string; size?: string; quantity?: number } | null;
  if (!body?.customer?.trim() || !body.phone?.trim() || !body.productId || !body.size || !Number.isInteger(body.quantity) || !body.quantity || body.quantity < 1 || body.quantity > 100) return NextResponse.json({ error: "Inquiry details are invalid." }, { status: 400 });
  const { data: product, error: productError } = await supabase.from("products").select("id,name,sku,price,cover_image_url").eq("id", body.productId).single();
  if (productError || !product) return NextResponse.json({ error: "Choose a product that still exists." }, { status: 400 });
  const { data: inquiry, error: insertError } = await supabase.from("order_inquiries").insert({ customer_name: body.customer.trim(), customer_phone: body.phone.trim(), source: "manual", status: "pending", subtotal: product.price * body.quantity, is_confirmed_purchase: false }).select("id,reference,created_at").single();
  if (insertError || !inquiry) return NextResponse.json({ error: "Could not save this inquiry." }, { status: 500 });
  const { error: itemError } = await supabase.from("inquiry_items").insert({ inquiry_id: inquiry.id, product_id: product.id, product_name: product.name, product_sku: product.sku, image_url: product.cover_image_url, size: body.size, color: "Not specified", quantity: body.quantity, unit_price: product.price });
  if (itemError) { await supabase.from("order_inquiries").delete().eq("id", inquiry.id); return NextResponse.json({ error: "Could not save inquiry product details." }, { status: 500 }); }
  return NextResponse.json({ ok: true, id: inquiry.reference }, { status: 201 });
}