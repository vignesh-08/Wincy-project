import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

type CartInput = { productId: string; size: string; color: string; quantity: number };

export async function GET() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ authenticated: false });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ authenticated: false }, { status: 401 });
  const [cartResult, wishlistResult] = await Promise.all([
    supabase.from("cart_items").select("quantity,color,product_variants(product_id,size)").eq("user_id", user.id),
    supabase.from("wishlists").select("product_id").eq("user_id", user.id),
  ]);
  if (cartResult.error || wishlistResult.error) return NextResponse.json({ error: "Could not load your saved bag." }, { status: 500 });
  const cart = (cartResult.data ?? []).flatMap((row) => {
    const variant = row.product_variants as unknown as { product_id: string; size: string } | null;
    return variant ? [{ productId: variant.product_id, size: variant.size, color: row.color, quantity: row.quantity }] : [];
  });
  return NextResponse.json({ authenticated: true, cart, wishlist: (wishlistResult.data ?? []).map((row) => row.product_id) });
}

export async function PUT(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "Supabase is not configured." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to sync your bag and wishlist." }, { status: 401 });
  const body = await request.json().catch(() => null) as { cart?: CartInput[]; wishlist?: string[] } | null;
  if (!body || !Array.isArray(body.cart) || !Array.isArray(body.wishlist) || body.cart.length > 100 || body.wishlist.length > 500) return NextResponse.json({ error: "Saved store data is invalid." }, { status: 400 });
  const cartRows: { user_id: string; product_variant_id: string; color: string; quantity: number }[] = [];
  for (const line of body.cart) {
    if (!line.productId || !line.size || !line.color || !Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > 100) return NextResponse.json({ error: "A saved cart item is invalid." }, { status: 400 });
    const [{ data: variant }, { data: product }] = await Promise.all([
      supabase.from("product_variants").select("id,stock_quantity,is_active").eq("product_id", line.productId).eq("size", line.size).eq("is_active", true).maybeSingle(),
      supabase.from("products").select("colors,status").eq("id", line.productId).maybeSingle(),
    ]);
    if (!variant || !product || product.status !== "active" || !product.colors.includes(line.color)) return NextResponse.json({ error: `The selected option for ${line.productId} is no longer available.` }, { status: 409 });
    if (line.quantity > variant.stock_quantity) return NextResponse.json({ error: `The selected quantity for size ${line.size} is no longer available.` }, { status: 409 });
    cartRows.push({ user_id: user.id, product_variant_id: variant.id, color: line.color, quantity: line.quantity });
  }
  const wishlistIds = [...new Set(body.wishlist.filter((id): id is string => typeof id === "string" && id.length <= 100))];
  const { error: clearCartError } = await supabase.from("cart_items").delete().eq("user_id", user.id);
  if (clearCartError) return NextResponse.json({ error: "Could not update your saved bag." }, { status: 500 });
  if (cartRows.length) {
    const { error } = await supabase.from("cart_items").insert(cartRows);
    if (error) return NextResponse.json({ error: "Could not save your bag." }, { status: 500 });
  }
  const { error: clearWishlistError } = await supabase.from("wishlists").delete().eq("user_id", user.id);
  if (clearWishlistError) return NextResponse.json({ error: "Could not update your wishlist." }, { status: 500 });
  if (wishlistIds.length) {
    const { error } = await supabase.from("wishlists").insert(wishlistIds.map((product_id) => ({ user_id: user.id, product_id })));
    if (error) return NextResponse.json({ error: "Could not save your wishlist." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}