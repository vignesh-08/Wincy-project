import type { Metadata } from "next";
import { seedProducts } from "@/lib/catalog";
import ProductDetails from "./product-details";

export function generateStaticParams() {
  return seedProducts.map((product) => ({ id: product.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = seedProducts.find((item) => item.id === id);
  return product ? { title: product.name, description: product.description, openGraph: { images: [product.image] } } : { title: "A little Wishe" };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProductDetails productId={id} />;
}