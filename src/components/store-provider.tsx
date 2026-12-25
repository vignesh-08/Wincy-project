"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Product, seedProducts } from "@/lib/catalog";

type CartLine = { productId: string; size: string; color: string; quantity: number };
type StoreContextValue = {
  products: Product[];
  cart: CartLine[];
  wishlist: string[];
  hydrated: boolean;
  setProducts: (products: Product[]) => void;
  addToCart: (line: CartLine) => void;
  setQuantity: (productId: string, size: string, quantity: number) => void;
  removeFromCart: (productId: string, size: string) => void;
  toggleWishlist: (productId: string) => void;
};

const StoreContext = createContext<StoreContextValue | null>(null);
const STORAGE_KEY = "wishe-closet-demo-v1";

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProductsState] = useState<Product[]>(seedProducts);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [customerStoreReady, setCustomerStoreReady] = useState(false);
  const [customerSignedIn, setCustomerSignedIn] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<{ products: Product[]; cart: CartLine[]; wishlist: string[] }>;
        if (parsed.products?.length) setProductsState(parsed.products);
        if (parsed.cart) setCart(parsed.cart);
        if (parsed.wishlist) setWishlist(parsed.wishlist);
      }
    } catch { /* Keep the seeded demo catalog if browser storage is unavailable. */ }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated || !process.env.NEXT_PUBLIC_SUPABASE_URL) return;
    fetch("/api/products").then((response) => response.ok ? response.json() : null).then((result: { products?: Product[] } | null) => {
      if (result?.products) setProductsState(result.products);
    }).catch(() => { /* Keep the browser-cached catalog if the API is temporarily unavailable. */ });
  }, [hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) { setCustomerStoreReady(true); return; }
    let active = true;
    fetch("/api/customer/store").then(async (response) => ({ response, result: await response.json().catch(() => null) as { authenticated?: boolean; cart?: CartLine[]; wishlist?: string[] } | null })).then(({ response, result }) => {
      if (!active) return;
      if (response.ok && result?.authenticated) {
        setCart(result.cart ?? []); setWishlist(result.wishlist ?? []); setCustomerSignedIn(true);
      }
      setCustomerStoreReady(true);
    }).catch(() => { if (active) setCustomerStoreReady(true); });
    return () => { active = false; };
  }, [hydrated]);

  useEffect(() => {
    if (!customerStoreReady || !customerSignedIn) return;
    void fetch("/api/customer/store", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cart, wishlist }) });
  }, [cart, wishlist, customerStoreReady, customerSignedIn]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify({ products, cart, wishlist }));
  }, [products, cart, wishlist, hydrated]);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      try {
        const value = JSON.parse(event.newValue) as { products: Product[]; cart: CartLine[]; wishlist: string[] };
        setProductsState(value.products ?? seedProducts); setCart(value.cart ?? []); setWishlist(value.wishlist ?? []);
      } catch { /* Ignore malformed cross-tab updates. */ }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const setProducts = useCallback((next: Product[]) => setProductsState(next), []);
  const addToCart = useCallback((line: CartLine) => setCart((current) => {
    const available = products.find((product) => product.id === line.productId)?.sizes.find((item) => item.size === line.size)?.stock ?? 0;
    const existing = current.find((item) => item.productId === line.productId && item.size === line.size && item.color === line.color);
    const nextQuantity = Math.min(available, (existing?.quantity ?? 0) + line.quantity);
    if (available < 1 || nextQuantity < 1) return current;
    return existing ? current.map((item) => item === existing ? { ...item, quantity: nextQuantity } : item) : [...current, { ...line, quantity: nextQuantity }];
  }), [products]);
  const setQuantity = useCallback((productId: string, size: string, quantity: number) => {
    const available = products.find((product) => product.id === productId)?.sizes.find((item) => item.size === size)?.stock ?? 0;
    setCart((current) => current.map((item) => item.productId === productId && item.size === size ? { ...item, quantity: Math.min(Math.max(1, quantity), available) } : item));
  }, [products]);
  const removeFromCart = useCallback((productId: string, size: string) => setCart((current) => current.filter((item) => item.productId !== productId || item.size !== size)), []);
  const toggleWishlist = useCallback((productId: string) => setWishlist((current) => current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId]), []);

  const value = useMemo(() => ({ products, cart, wishlist, hydrated, setProducts, addToCart, setQuantity, removeFromCart, toggleWishlist }), [products, cart, wishlist, hydrated, setProducts, addToCart, setQuantity, removeFromCart, toggleWishlist]);
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore must be used within StoreProvider");
  return value;
}