import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findProduct } from "@/lib/catalog/queries";
import { getCatalog } from "@/lib/server/catalog";
import { getProductFolderImages } from "@/lib/server/product-images";
import { ProductDetail } from "@/components/shop/ProductDetail";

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
  const product = findProduct(await getCatalog(), id);
  if (!product) notFound();
  const images = getProductFolderImages(id);
  const extraImages = product.galleryImages && product.galleryImages.length > 0 ? [] : images.gallery;
  return <ProductDetail product={product} extraImages={extraImages} featureImages={images.features} />;
}
