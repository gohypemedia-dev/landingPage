import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { findCollection } from "@/lib/catalog/queries";

import { collectionMetadata, CollectionView } from "@/components/CollectionView";
import { COLLECTION_PATHS } from "@/lib/catalog/schema";
import { getCatalog } from "@/lib/server/catalog";

// Collections added later in the admin render on first visit.
export async function generateStaticParams() {
  return (await getCatalog()).collections.filter((c) => !COLLECTION_PATHS[c.slug]).map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return (await collectionMetadata(slug)) ?? {};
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
  const { slug } = await params;
  // International, Living and Bedroom keep their short addresses.
  if (COLLECTION_PATHS[slug]) redirect(COLLECTION_PATHS[slug]);
  // Old link (footer / story card) to a collection that may not exist in the saved catalog.
  if (slug === "international-collection" && !findCollection(await getCatalog(), slug)) redirect("/international");
  return <CollectionView slug={slug} />;
}
