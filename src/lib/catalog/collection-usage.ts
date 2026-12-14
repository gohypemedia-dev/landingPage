import { HOMEPAGE_ROW_COLLECTIONS } from "@/data/collections";
import { ROOMS } from "@/data/categories";
import type { Catalog, Collection } from "@/lib/catalog/schema";

const ROW_NAMES: Record<string, string> = {
  [HOMEPAGE_ROW_COLLECTIONS.newDesigns]: "Homepage “New Designs” row",
  [HOMEPAGE_ROW_COLLECTIONS.bestSellers]: "Homepage “Best Sellers” row",
  [HOMEPAGE_ROW_COLLECTIONS.onlineExclusive]: "Homepage “Online Exclusive” row",
};

/** Where on the site a collection appears, besides its own page (shown in the admin). */
export function collectionUsage(catalog: Catalog, collection: Collection): string[] {
  const used: string[] = [];
  if (ROW_NAMES[collection.slug]) used.push(ROW_NAMES[collection.slug]);
  if (collection.slug === "international") used.push("Top menu");
  if (collection.layout === "room" && catalog.collections.find((c) => c.layout === "room" && c.room === collection.room) === collection) {
    used.push(`Top menu (${ROOMS.find((r) => r.key === collection.room)?.label ?? collection.room})`);
  }
  for (const parent of catalog.collections) {
    if (parent.slug !== collection.slug && parent.childSlugs.includes(collection.slug) && parent.layout === "collections") {
      used.push(`Row on ${parent.title}${parent.slug === "international" ? " and in the top menu" : ""}`);
    }
  }
  return used;
}

/** One line describing what a collection page shows. */
export function collectionSummary(catalog: Catalog, c: Collection, productCount: number): string {
  if (c.layout === "collections") return `${c.childSlugs.length} collection row(s)`;
  if (c.layout === "room") {
    const room = ROOMS.find((r) => r.key === c.room)?.label ?? c.room;
    return `Rows of the ${catalog.categories.filter((cat) => cat.room === c.room).length} ${room} categories`;
  }
  const how = c.source === "manual" ? "chosen" : c.source === "newest" ? "newest first" : c.source === "bestsellers" ? "most reviewed first" : "lowest price first";
  return `${productCount} product(s), ${how}`;
}
