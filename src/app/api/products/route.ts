import { NextResponse } from "next/server";
import { seedProducts } from "@/lib/catalog";
import { productInputSchema } from "@/lib/product-validation";
import { getAdminClient } from "@/lib/supabase/authorization";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function mapProduct(row: Record<string, unknown>) {
  const images = (row.product_images as { image_url: string; position: number }[] | null)?.sort((a, b) => a.position - b.position).map((image) => image.image_url) ?? [];
  const variants = (row.product_variants as { size: string; stock_quantity: number; is_active?: boolean }[] | null)?.filter((item) => item.is_active !== false) ?? [];
  return {
    id: String(row.id), sku: String(row.sku), name: String(row.name), category: String(row.category),
    price: Number(row.price), compareAt: row.compare_at_price ? Number(row.compare_at_price) : undefined,
    image: String(row.cover_image_url ?? images[0] ?? ""), images: images.length ? images : [String(row.cover_image_url ?? "")],
    description: String(row.description ?? ""), colors: (row.colors as string[] | null) ?? [],
    sizes: variants.map((item) => ({ size: item.size, stock: Number(item.stock_quantity) })),
    isNew: Boolean(row.is_new), isBestseller: Boolean(row.is_bestseller), fabric: String(row.fabric ?? ""),
    createdAt: String(row.created_at ?? "").slice(0, 10),
  };
}

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ products: seedProducts, demo: true });
  const { data, error } = await supabase.from("products").select("*, product_images(image_url,position), product_variants(size,stock_quantity,is_active)").eq("status", "active").order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Could not load the product collection." }, { status: 500 });
  return NextResponse.json({ products: (data ?? []).map((row) => mapProduct(row as unknown as Record<string, unknown>)), demo: false });
}

export async function POST(request: Request) {
  const { supabase, error: authError } = await getAdminClient();
  if (!supabase) return NextResponse.json({ error: authError }, { status: 401 });
  const parsed = productInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Product details are invalid.", details: parsed.error.issues }, { status: 400 });
  const product = parsed.data;
  const { error } = await supabase.from("products").insert({ id: product.id, sku: product.sku, name: product.name, category: product.category, price: product.price, compare_at_price: product.compareAt ?? null, cover_image_url: product.image, description: product.description, colors: product.colors, fabric: product.fabric, is_new: product.isNew ?? false, is_bestseller: product.isBestseller ?? false, status: "active" });
  if (error) return NextResponse.json({ error: error.code === "23505" ? "That SKU is already in use." : "Could not create product." }, { status: error.code === "23505" ? 409 : 500 });
  const imageUrls = [...new Set([product.image, ...product.images])];
  const imagesResult = imageUrls.length ? await supabase.from("product_images").insert(imageUrls.map((image_url, position) => ({ product_id: product.id, image_url, position }))) : { error: null };
  const variantsResult = await supabase.from("product_variants").insert(product.sizes.map((variant) => ({ product_id: product.id, size: variant.size, color: product.colors[0] ?? "Default", stock_quantity: variant.stock, is_active: true })));
  if (imagesResult.error || variantsResult.error) return NextResponse.json({ error: "Product was created, but some images or sizes could not be saved. Please review it before publishing." }, { status: 500 });
  return NextResponse.json({ product }, { status: 201 });
}