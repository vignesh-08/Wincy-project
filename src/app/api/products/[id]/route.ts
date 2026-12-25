import { NextResponse } from "next/server";
import { productInputSchema } from "@/lib/product-validation";
import { getAdminClient } from "@/lib/supabase/authorization";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, error: authError } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: authError }, { status: 401 });
  const { id } = await params;
  const parsed = productInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success || parsed.data.id !== id) return NextResponse.json({ error: "Product details are invalid." }, { status: 400 });
  const product = parsed.data;
  const { error } = await supabase.from("products").update({ sku: product.sku, name: product.name, category: product.category, price: product.price, compare_at_price: product.compareAt ?? null, cover_image_url: product.image, description: product.description, colors: product.colors, fabric: product.fabric, is_new: product.isNew ?? false, is_bestseller: product.isBestseller ?? false }).eq("id", id);
  if (error) return NextResponse.json({ error: error.code === "23505" ? "That SKU is already in use." : "Could not update product." }, { status: error.code === "23505" ? 409 : 500 });
  await supabase.from("product_images").delete().eq("product_id", id);
  const imageUrls = [...new Set([product.image, ...product.images])];
  const imageResult = imageUrls.length ? await supabase.from("product_images").insert(imageUrls.map((image_url, position) => ({ product_id: id, image_url, position }))) : { error: null };
  const { data: existingVariants, error: existingError } = await supabase.from("product_variants").select("id,size,color,stock_quantity").eq("product_id", id).eq("is_active", true);
  if (existingError) return NextResponse.json({ error: "Could not load existing size stock." }, { status: 500 });
  const adminUser = await supabase.auth.getUser();
  const desiredKeys = new Set(product.sizes.map((variant) => `${variant.size}\u0000${product.colors[0] ?? "Default"}`));
  for (const variant of product.sizes) {
    const color = product.colors[0] ?? "Default";
    const existing = (existingVariants ?? []).find((item) => item.size === variant.size && item.color === color);
    if (!existing) {
      const { error: insertVariantError } = await supabase.from("product_variants").insert({ product_id: id, size: variant.size, color, stock_quantity: variant.stock, is_active: true });
      if (insertVariantError) return NextResponse.json({ error: "Could not save product size stock." }, { status: 500 });
      continue;
    }
    const difference = variant.stock - existing.stock_quantity;
    const { error: updateVariantError } = await supabase.from("product_variants").update({ stock_quantity: variant.stock, is_active: true }).eq("id", existing.id);
    if (updateVariantError) return NextResponse.json({ error: "Could not update product size stock." }, { status: 500 });
    if (difference) {
      const { error: historyError } = await supabase.from("inventory").insert({ product_variant_id: existing.id, change_quantity: difference, quantity_after: variant.stock, reason: "product_edit", note: "Stock changed in the product editor", changed_by: adminUser.data.user?.id ?? null });
      if (historyError) return NextResponse.json({ error: "Stock was changed, but its audit entry could not be saved." }, { status: 500 });
    }
  }
  for (const existing of existingVariants ?? []) {
    if (desiredKeys.has(`${existing.size}\u0000${existing.color}`)) continue;
    const { error: retireError } = await supabase.from("product_variants").update({ stock_quantity: 0, is_active: false }).eq("id", existing.id);
    if (retireError) return NextResponse.json({ error: "Could not retire a removed size." }, { status: 500 });
    if (existing.stock_quantity > 0) {
      const { error: historyError } = await supabase.from("inventory").insert({ product_variant_id: existing.id, change_quantity: -existing.stock_quantity, quantity_after: 0, reason: "variant_retired", note: "Size removed in product editor", changed_by: adminUser.data.user?.id ?? null });
      if (historyError) return NextResponse.json({ error: "Size was retired, but its audit entry could not be saved." }, { status: 500 });
    }
  }
  if (imageResult.error) return NextResponse.json({ error: "Product details were updated, but its images need a second save." }, { status: 500 });
  return NextResponse.json({ product });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { supabase, error: authError } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: authError }, { status: 401 });
  const { id } = await params;
  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) return NextResponse.json({ error: "Could not remove product." }, { status: 500 });
  return NextResponse.json({ ok: true });
}