import { Product } from "@/types";

export type CollectionKey = "new" | "bestsellers" | "exclusive" | "international" | "italian" | "malaysian" | "american";

// Curated groups that mix categories. Each has a homepage row and its own page at /collections/<slug>.
export const COLLECTIONS: {
  key: CollectionKey;
  slug: string;
  title: string;
  hero: string;
  intro: string;
}[] = [
  {
    key: "new",
    slug: "new-designs",
    title: "New Designs",
    hero: "/images/mf-signature-curved-living.jpg",
    intro: "The latest sofas, recliners, beds, dining sets and decor to arrive at our Kurnool showroom.",
  },
  {
    key: "bestsellers",
    slug: "best-sellers",
    title: "Best Sellers",
    hero: "/images/mf-living-suite-311.jpg",
    intro: "The pieces our customers in Kurnool and across Rayalaseema choose most often.",
  },
  {
    key: "exclusive",
    slug: "online-exclusive",
    title: "Online Exclusive",
    hero: "/images/mf-fluted-luxury-lounge.jpg",
    intro: "Designs picked for online enquiries, with the same showroom service and delivery.",
  },
  {
    key: "international",
    slug: "international-collection",
    title: "International Collection",
    hero: "/images/mf-showroom-warehouse.jpg",
    intro: "Pieces designed abroad or made with imported materials such as Italian marble, German mechanisms and Belgian linen.",
  },
  {
    key: "italian",
    slug: "italian",
    title: "Italian Collection",
    hero: "/images/dining-sets-hq.jpg",
    intro: "Sculptural Italian marble dining tables, European bouclé sofas, and refined minimalist silhouettes curated for Kurnool homes.",
  },
  {
    key: "malaysian",
    slug: "malaysian",
    title: "Malaysian Collection",
    hero: "/images/bedroom-banner-light.jpg",
    intro: "Precision-crafted Malaysian solid hardwood dining sets, beds, and warm contemporary silhouettes built for lasting everyday comfort.",
  },
  {
    key: "american",
    slug: "american",
    title: "American Collection",
    hero: "/images/american-banner-light.jpg",
    intro: "Generously proportioned American-style zero-gravity motorized recliners, plush home theatre rows, and sink-in luxury lounges.",
  },
];

// International Collection: designed abroad or built with imported materials. Add or remove product ids here.
const INTERNATIONAL_IDS = [
  "eave-modular-sofa",
  "echasse-smoked-vase",
  "hashira-ambient-column-lamp",
  "italian-marble-dining-table",
  "cloudcomfort-motorized-recliner",
  "bespoke-motorized-curtains",
];

// Showcase pieces lead the "New Designs" collection
const STAGE_IDS = ["eave-modular-sofa", "echasse-smoked-vase", "hashira-ambient-column-lamp"];

/** A collection drawn from the live product list (useCatalog().products or getCatalog().products). */
export const getCollectionProducts = (products: Product[], key: CollectionKey): Product[] => {
  const stage = STAGE_IDS.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p);
  const rest = products.filter((p) => !STAGE_IDS.includes(p.id));
  if (key === "international") return INTERNATIONAL_IDS.map((id) => products.find((p) => p.id === id)).filter((p): p is Product => !!p);
  if (key === "italian") {
    const tagged = products.filter((p) => p.categories?.includes("italian")).reverse();
    const matched = products.filter(
      (p) =>
        !p.categories?.includes("italian") &&
        /italian|onyx|carrara|emperador|crema|verona|palazzo|nero|marble|eave|echasse|venetian/i.test(`${p.name} ${p.subtitle} ${p.materials}`),
    );
    return [...tagged, ...matched];
  }
  if (key === "malaysian") {
    const tagged = products.filter((p) => p.categories?.includes("malaysian")).reverse();
    const matched = products.filter(
      (p) =>
        !p.categories?.includes("malaysian") &&
        /malaysian|walnut|teak|fluted|trestle|pillar|cane|nordic|kyoto|savannah|sierra/i.test(`${p.name} ${p.subtitle} ${p.materials}`),
    );
    return [...tagged, ...matched];
  }
  if (key === "american") {
    const tagged = products.filter((p) => p.categories?.includes("american")).reverse();
    const matched = products.filter(
      (p) =>
        !p.categories?.includes("american") &&
        /american|recliner|cinema|theatre|sectional|cloud|plush|lounger|zero-gravity|okin/i.test(`${p.name} ${p.subtitle} ${p.materials}`),
    );
    return [...tagged, ...matched];
  }
  if (key === "bestsellers") return [...products].sort((a, b) => b.reviewCount - a.reviewCount);
  if (key === "exclusive") return [...products].sort((a, b) => (a.priceINR ?? a.priceUSD) - (b.priceINR ?? b.priceUSD)).slice(0, 8);
  return [...stage, ...rest.sort((a, b) => b.year - a.year)];
};

export const collectionHref = (key: CollectionKey) => `/collections/${COLLECTIONS.find((c) => c.key === key)!.slug}`;
