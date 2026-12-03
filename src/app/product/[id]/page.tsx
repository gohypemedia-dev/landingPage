import { Suspense } from "react";
import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { notFound } from "next/navigation";
import { findProduct } from "@/lib/catalog/queries";
import { CATALOG_TAG, getCatalog } from "@/lib/server/catalog";
import { getProductFolderImages } from "@/lib/server/product-images";
import { ProductDetail } from "@/components/shop/ProductDetail";

async function getCachedProductData(id: string) {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("max");
  const product = findProduct(await getCatalog(), id);
  if (!product) return null;
  const images = await getProductFolderImages(id);
  return { product, featureImages: images.features };
}

// Prerenders every product; ones added later in the admin render on first visit.
export async function generateStaticParams() {
  const { products } = await getCatalog();
  return products.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = findProduct(await getCatalog(), id);
  if (!product) return {};
  return {
    title: `${product.name} | Mallikarjuna Furniture World Kurnool`,
    description: product.subtitle,
    openGraph: { images: [product.primaryImage] },
  };
}

// params is read inside Suspense so the route keeps a shared App Shell for instant navigation
export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getCachedProductData(id);
  if (!data) notFound();
  const extraImages: string[] = [];
  return <ProductDetail product={data.product} extraImages={extraImages} featureImages={data.featureImages} />;
}
