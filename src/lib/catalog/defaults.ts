import { SHOP_CATEGORIES } from "@/data/categories";
import { PRODUCTS } from "@/data/products";
import { builtInCollections } from "@/data/collections";
import { toCategory, toCollection, type Catalog } from "@/lib/catalog/schema";
import type { Product } from "@/types";

/**
 * The catalog as it was built into the code (src/data/products.ts and
 * src/data/categories.ts). The site shows this until the catalog is imported
 * into the database (Admin → Products → Import), and whenever the database is
 * unreachable. The import copies exactly these records.
 */
const DEFAULT_PRODUCTS: Product[] = PRODUCTS.map((p) => ({
  ...p,
  priceINR: p.priceINR ?? Math.round(p.priceUSD * 83.5),
  categories: SHOP_CATEGORIES.filter((c) => c.match(p)).map((c) => c.slug),
}));

export const DEFAULT_CATALOG: Catalog = {
  products: DEFAULT_PRODUCTS,
  collections: builtInCollections(DEFAULT_PRODUCTS).map(toCollection),
  categories: SHOP_CATEGORIES.map((c, i) =>
    toCategory({
      slug: c.slug,
      label: c.label,
      room: c.room,
      image: c.image,
      href: c.href === `/category/${c.slug}` ? "" : c.href,
      description: "",
      position: (i + 1) * 10,
    }),
  ),
};
