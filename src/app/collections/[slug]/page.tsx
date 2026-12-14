import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COLLECTIONS, getCollectionProducts } from "@/data/collections";
import { CategoryLandingTemplate } from "@/components/CategoryLandingTemplate";
import { getCatalog } from "@/lib/server/catalog";

export function generateStaticParams() {
  return COLLECTIONS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const [{ slug }, catalog] = await Promise.all([params, getCatalog()]);
  const collection = COLLECTIONS.find((c) => c.slug === slug);
  if (!collection) return {};
  const adminCat = catalog.categories.find((c) => c.slug === collection.slug);
  const title = adminCat?.label || collection.title;
  const intro = adminCat?.description || collection.intro;
  return {
    title: `${title} | Mallikarjuna Furniture World Kurnool`,
    description: intro,
  };
}

// params is read inside Suspense so the route keeps a shared App Shell for instant navigation
export default function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh" }} />}>
      <CollectionContent params={params} />
    </Suspense>
  );
}

async function CollectionContent({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, catalog] = await Promise.all([params, getCatalog()]);
  const collection = COLLECTIONS.find((c) => c.slug === slug);
  if (!collection) notFound();
  const adminCat = catalog.categories.find((c) => c.slug === collection.slug);
  const title = adminCat?.label || collection.title;
  const intro = adminCat?.description || collection.intro;
  const heroImage = adminCat?.image || collection.hero;
  return (
    <CategoryLandingTemplate
      categorySlug={`collections/${collection.slug}`}
      categoryName={title}
      heading={title}
      subheading={title}
      introduction={intro}
      categoryTiles={[]}
      products={getCollectionProducts(catalog.products, collection.key)}
      heroImage={heroImage}
      hideBreadcrumb
      hideCount={collection.slug === "malaysian" || collection.slug === "italian" || collection.slug === "american"}
    />
  );
}
