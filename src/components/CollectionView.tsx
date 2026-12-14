import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryLandingTemplate } from "@/components/CategoryLandingTemplate";
import { InternationalSectionsView } from "@/components/InternationalSectionsView";
import { RoomSectionsTemplate } from "@/components/RoomSectionsTemplate";
import { collectionProducts, findCollection } from "@/lib/catalog/queries";
import { getCatalog } from "@/lib/server/catalog";

/** Title and description for a collection's page, or null if it doesn't exist (deleted in the admin). */
export async function collectionMetadata(slug: string): Promise<Metadata | null> {
  const collection = findCollection(await getCatalog(), slug);
  if (!collection) return null;
  return {
    title: `${collection.title} | Mallikarjuna Furniture World Kurnool`,
    description: collection.intro || undefined,
  };
}

/** Renders any collection from Admin → Collections, in the layout chosen there. */
export async function CollectionView({ slug }: { slug: string }) {
  const catalog = await getCatalog();
  const collection = findCollection(catalog, slug);
  if (!collection) notFound();

  if (collection.layout === "collections") return <InternationalSectionsView slug={collection.slug} />;

  if (collection.layout === "room") {
    return (
      <RoomSectionsTemplate
        room={collection.room}
        roomLabel={collection.title}
        heroImage={collection.heroImage}
        excludeProductCategories={collection.room === "outdoor" ? [] : ["outdoor"]}
      />
    );
  }

  return (
    <CategoryLandingTemplate
      categorySlug={collection.href.replace(/^\//, "")}
      categoryName={collection.title}
      heading={collection.title}
      subheading={collection.title}
      introduction={collection.intro}
      categoryTiles={[]}
      products={collectionProducts(catalog, collection)}
      heroImage={collection.heroImage}
      hideBreadcrumb
      hideCount={!collection.showCount}
    />
  );
}
