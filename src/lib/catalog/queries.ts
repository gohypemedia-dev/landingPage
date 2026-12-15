import type { Catalog, Category, Collection } from "@/lib/catalog/schema";
import type { Product } from "@/types";

/** Products listed under a category, in catalog order. */
export const categoryProducts = (catalog: Catalog, slug: string): Product[] =>
  catalog.products.filter((p) => p.categories?.includes(slug));

/** Categories served by /category/[slug] (the rest link to their own Kurnool pages). */
export const ownPageCategories = (catalog: Catalog): Category[] => catalog.categories.filter((c) => c.hasOwnPage);

export const findProduct = (catalog: Catalog, id: string) => catalog.products.find((p) => p.id === id);

export const findCollection = (catalog: Catalog, slug: string) => catalog.collections.find((c) => c.slug === slug);

const price = (p: Product) => p.priceINR ?? p.priceUSD;
const SORTS: Record<Exclude<Collection["source"], "manual">, (a: Product, b: Product) => number> = {
  newest: (a, b) => b.year - a.year,
  bestsellers: (a, b) => b.reviewCount - a.reviewCount,
  "lowest-price": (a, b) => price(a) - price(b),
};

/** Products in a menu group's categories, as on a "rows of categories" page (Living, Bedroom). */
export function roomProducts(catalog: Catalog, room: string): Product[] {
  const slugs = new Set(catalog.categories.filter((c) => c.room === room).map((c) => c.slug));
  return catalog.products.filter(
    (p) => p.categories?.some((s) => slugs.has(s)) && (room === "outdoor" || !p.categories?.includes("outdoor")),
  );
}

/**
 * The products a collection shows, e.g. as a row on another collection's page. A grid
 * shows the chosen ones in order, or for an automatic collection the chosen ones first and
 * then every other product, sorted. "Rows of categories" collections give their categories'
 * products, and "rows of collections" ones their rows' products.
 */
export function collectionProducts(catalog: Catalog, collection: Collection | undefined, seen = new Set<string>()): Product[] {
  if (!collection || seen.has(collection.slug)) return [];
  seen.add(collection.slug);
  if (collection.layout === "room") return roomProducts(catalog, collection.room);
  if (collection.layout === "collections") {
    const all = childCollections(catalog, collection).flatMap((c) => collectionProducts(catalog, c, seen));
    return all.filter((p, i) => all.findIndex((q) => q.id === p.id) === i);
  }
  const chosen = collection.productIds
    .map((id) => findProduct(catalog, id))
    .filter((p): p is Product => !!p);
  const chosenIds = new Set(chosen.map((p) => p.id));
  const byCategory = catalog.products.filter(
    (p) => !chosenIds.has(p.id) && (p.categories ?? []).includes(collection.slug),
  );
  let list = [...byCategory, ...chosen];
  if (collection.source !== "manual") {
    const ids = new Set(list.map((p) => p.id));
    list = [...list, ...catalog.products.filter((p) => !ids.has(p.id)).sort(SORTS[collection.source])];
  }
  return collection.limit > 0 ? list.slice(0, collection.limit) : list;
}

/** The collections a "rows of other collections" collection shows, in order. */
export const childCollections = (catalog: Catalog, collection: Collection | undefined): Collection[] =>
  (collection?.childSlugs ?? [])
    .map((slug) => findCollection(catalog, slug))
    .filter((c): c is Collection => !!c && c.slug !== collection?.slug);
