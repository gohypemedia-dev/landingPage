import type { CollectionInput } from "@/lib/catalog/schema";
import type { Product } from "@/types";

// The built-in collections: what the site shows until a collection is first saved in Admin → Collections,
// which copies these into the database. After that, edit collections in the admin, not here.

/** Homepage product rows show these collections (Admin → Homepage sections → Product rows sets their titles). */
export const HOMEPAGE_ROW_COLLECTIONS = {
  newDesigns: "new-designs",
  bestSellers: "best-sellers",
  onlineExclusive: "online-exclusive",
} as const;

/**
 * Page-only categories that stood in for these pages before collections were editable. Their saved photo,
 * name and introduction are carried over into the matching collection, and they no longer show as categories.
 */
export const LEGACY_PAGE_CATEGORIES: Record<string, string> = {
  living: "/living",
  bedroom: "/bedroom",
  international: "/international",
  italian: "/collections/italian",
  malaysian: "/collections/malaysian",
  american: "/collections/american",
};

type Legacy = {
  /** Saved values of the old page-only categories, by slug. */
  categories: Record<string, { label?: string; image?: string; description?: string }>;
  /** Saved Admin → International page content (section titles and flag images). */
  internationalSections: { key: string; title?: string; flagImage?: string }[];
};

/** The product lists the Italian, Malaysian and American collections were built from before they were editable. */
const RULES: Record<string, RegExp> = {
  italian: /italian|onyx|carrara|emperador|crema|verona|palazzo|nero|marble|eave|echasse|venetian/i,
  malaysian: /malaysian|walnut|teak|fluted|trestle|pillar|cane|nordic|kyoto|savannah|sierra/i,
  american: /american|recliner|cinema|theatre|sectional|cloud|plush|lounger|zero-gravity|okin/i,
};

const ruleProducts = (products: Product[], key: string) => {
  const tagged = products.filter((p) => p.categories?.includes(key)).reverse();
  const matched = products.filter((p) => !p.categories?.includes(key) && RULES[key].test(`${p.name} ${p.subtitle} ${p.materials}`));
  return [...tagged, ...matched].map((p) => p.id);
};

const base = (input: Partial<CollectionInput> & Pick<CollectionInput, "slug" | "title" | "heroImage" | "position">): CollectionInput => ({
  menuLabel: "",
  tagline: "",
  icon: "",
  intro: "",
  layout: "products",
  source: "manual",
  productIds: [],
  limit: 0,
  childSlugs: [],
  room: "living",
  showCount: true,
  ...input,
});

/** The built-in collections, with product lists taken from the current products. */
export function builtInCollections(products: Product[], legacy: Legacy = { categories: {}, internationalSections: [] }): CollectionInput[] {
  const cat = (slug: string) => legacy.categories[slug] ?? {};
  const section = (key: string): { title?: string; flagImage?: string } =>
    legacy.internationalSections.find((s) => s.key === key) ?? {};
  const has = (ids: string[]) => ids.filter((id) => products.some((p) => p.id === id));

  const country = (slug: string, title: string, menuLabel: string, tagline: string, heroImage: string, intro: string, position: number, icon = "") =>
    base({
      slug,
      title: cat(slug).label || section(slug).title || title,
      menuLabel,
      tagline,
      heroImage: cat(slug).image || heroImage,
      icon: section(slug).flagImage || icon,
      intro: cat(slug).description || intro,
      productIds: ruleProducts(products, slug),
      showCount: false,
      position,
    });

  return [
    base({
      slug: "international",
      title: cat("international").label || "International Collection",
      menuLabel: "International",
      heroImage: cat("international").image || "/images/mf-showroom-warehouse.jpg",
      intro:
        cat("international").description ||
        "Explore our International furniture collections in Kurnool: sculpted Italian marble & European silhouettes, Malaysian solid hardwood craft, and plush American recliners & lounges.",
      layout: "collections",
      childSlugs: ["italian", "malaysian", "american"],
      position: 10,
    }),
    country(
      "italian",
      "Italian Collection",
      "Italian",
      "Marble & European Luxury",
      "/images/dining-sets-hq.jpg",
      "Sculptural Italian marble dining tables, European bouclé sofas, and refined minimalist silhouettes curated for Kurnool homes.",
      20,
    ),
    country(
      "malaysian",
      "Malaysian Collection",
      "Malaysian",
      "Solid Hardwood Craft",
      "/images/bedroom-banner-light.jpg",
      "Precision-crafted Malaysian solid hardwood dining sets, beds, and warm contemporary silhouettes built for lasting everyday comfort.",
      30,
      "/images/flag-malaysia.png",
    ),
    country(
      "american",
      "American Collection",
      "American",
      "Plush Recliners & Lounges",
      "/images/american-banner-light.jpg",
      "Generously proportioned American-style zero-gravity motorized recliners, plush home theatre rows, and sink-in luxury lounges.",
      40,
    ),
    base({
      slug: "living",
      title: cat("living").label || "Living",
      heroImage: cat("living").image || "/images/living-banner-light.jpg",
      intro:
        cat("living").description ||
        "Explore the complete Living Room furniture collection in Kurnool: luxury sofas, motorized recliners, home theatre rows, designer chairs, and marble coffee tables.",
      layout: "room",
      room: "living",
      position: 50,
    }),
    base({
      slug: "bedroom",
      title: cat("bedroom").label || "Bedroom",
      heroImage: cat("bedroom").image || "/images/bedroom-banner-light.jpg",
      intro:
        cat("bedroom").description ||
        "Explore the complete Bedroom furniture collection in Kurnool: solid teakwood beds & hydraulic cots, sliding & cane wardrobes, and designer dressing tables.",
      layout: "room",
      room: "bedroom",
      position: 60,
    }),
    base({
      slug: HOMEPAGE_ROW_COLLECTIONS.newDesigns,
      title: "New Designs",
      heroImage: "/images/mf-signature-curved-living.jpg",
      intro: "The latest sofas, recliners, beds, dining sets and decor to arrive at our Kurnool showroom.",
      source: "newest",
      // Showcase pieces lead the row
      productIds: has(["eave-modular-sofa", "echasse-smoked-vase", "hashira-ambient-column-lamp"]),
      position: 70,
    }),
    base({
      slug: HOMEPAGE_ROW_COLLECTIONS.bestSellers,
      title: "Best Sellers",
      heroImage: "/images/mf-living-suite-311.jpg",
      intro: "The pieces our customers in Kurnool and across Rayalaseema choose most often.",
      source: "bestsellers",
      position: 80,
    }),
    base({
      slug: HOMEPAGE_ROW_COLLECTIONS.onlineExclusive,
      title: "Online Exclusive",
      heroImage: "/images/mf-fluted-luxury-lounge.jpg",
      intro: "Designs picked for online enquiries, with the same showroom service and delivery.",
      source: "lowest-price",
      limit: 8,
      position: 90,
    }),
    base({
      slug: "international-collection",
      title: "International Collection",
      heroImage: "/images/mf-showroom-warehouse.jpg",
      intro: "Pieces designed abroad or made with imported materials such as Italian marble, German mechanisms and Belgian linen.",
      productIds: has([
        "eave-modular-sofa",
        "echasse-smoked-vase",
        "hashira-ambient-column-lamp",
        "italian-marble-dining-table",
        "cloudcomfort-motorized-recliner",
        "bespoke-motorized-curtains",
      ]),
      position: 100,
    }),
  ];
}
