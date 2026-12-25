import type { Metadata } from "next";
import { Storefront } from "@/components/storefront";

export const metadata: Metadata = { title: "The Collection", description: "Find your next favourite in the WISHE CLOSET collection." };

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ category?: string; view?: string }> }) {
  const { category = "", view } = await searchParams;
  return <Storefront mode="shop" initialCategory={category} initialView={view === "wishlist" ? "wishlist" : "all"} />;
}