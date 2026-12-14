import type { Metadata } from "next";

import { collectionMetadata, CollectionView } from "@/components/CollectionView";

export async function generateMetadata(): Promise<Metadata> {
  const meta = await collectionMetadata("international");
  if (!meta) return {};
  return {
    ...meta,
    title: `${String(meta.title).split(" | ")[0]} | Italian, Malaysian & American — Mallikarjuna Furniture World`,
  };
}

// Edited in Admin → Collections → International Collection
export default function InternationalPage() {
  return <CollectionView slug="international" />;
}
