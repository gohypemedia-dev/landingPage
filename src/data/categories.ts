import { Product } from "@/types";

// The built-in categories: the starting point that Admin → Products → Import copies into the database,
// and what the site shows until then. Live categories come from useCatalog() / getCatalog().
// `match` decides which products belong; a product can appear in more than one category (e.g. a centre table is also a coffee table).
export type Room = "living" | "bedroom" | "mattresses" | "dining" | "study" | "outdoor" | "decor" | "furnishings";

export interface ShopCategory {
  slug: string;
  room: Room;
  label: string;
  href: string;
  image: string;
  match: (p: Product) => boolean;
  /** Show as a Popular Categories circle on the homepage (default true) */
  inCircles?: boolean;
}

const text = (p: Product) => `${p.name} ${p.subtitle}`.toLowerCase();

export const SHOP_CATEGORIES: ShopCategory[] = [
  { slug: "recliners", room: "living", label: "Recliners", href: "/recliners-kurnool", image: "/images/catalogue-recliner-featured.jpg", match: (p) => p.category === "recliners" && !p.categories?.includes("home-theatres") && !/home theatre|cinema|theatre row/.test(text(p)) },
  { slug: "sofas", room: "living", label: "Sofas", href: "/sofas-kurnool", image: "/images/mf-signature-curved-living.jpg", match: (p) => p.category === "sofas" && !p.categories?.includes("outdoor") },
  { slug: "home-theatres", room: "living", label: "Home Theatres", href: "/home-theatres-kurnool", image: "/images/home-theatre-cognac-rows.jpg", match: (p) => /home theatre|cinema|theatre row/.test(text(p)) || Boolean(p.categories?.includes("home-theatres")), inCircles: false },
  { slug: "dining", room: "dining", label: "Dining Sets", href: "/dining-tables-kurnool", image: "/images/dining-sets-hq.jpg", match: (p) => p.category === "dining" && !p.categories?.includes("outdoor") },
  { slug: "beds", room: "bedroom", label: "Beds & Cots", href: "/beds-cots-kurnool", image: "/images/796767853_18093958568640692_8492671734547745348_n.webp", match: (p) => p.category === "beds" && !p.categories?.includes("wardrobes") && !p.categories?.includes("dressing-tables") && !/mattress/.test(text(p)) },
  { slug: "mattresses", room: "mattresses", label: "Mattresses", href: "/mattresses-kurnool", image: "/images/bedroom-space.jpg", match: (p) => /mattress/.test(text(p)) },
  { slug: "curtains", room: "furnishings", label: "Curtains & Blinds", href: "/curtains-blinds-kurnool", image: "/images/banner-living.jpg", match: (p) => p.category === "curtains" },
  { slug: "decor", room: "decor", label: "Decor", href: "/category/decor", image: "/images/echasse-vase.jpg", match: (p) => p.category === "objects" || p.category === "lighting" },
  { slug: "wardrobes", room: "bedroom", label: "Wardrobes", href: "/category/wardrobes", image: "/images/bedroom-space.jpg", match: (p) => /wardrobe/.test(text(p)) },
  { slug: "chairs", room: "living", label: "Chairs", href: "/category/chairs", image: "/images/lookbook.jpg", match: (p) => !p.categories?.includes("outdoor") && !/outdoor|garden|patio|balcony/.test(text(p)) && /\b(arm)?chairs?\b/.test(p.name.toLowerCase()) },
  { slug: "outdoor", room: "outdoor", label: "Outdoor", href: "/category/outdoor", image: "/images/sustainable-space.jpg", match: (p) => /outdoor|garden|patio|balcony/.test(text(p)) },
  { slug: "dressing-tables", room: "bedroom", label: "Dressing Table", href: "/category/dressing-tables", image: "/images/hashira-lamp.jpg", match: (p) => /dressing|vanity/.test(text(p)) },
  { slug: "study-office", room: "study", label: "Study & Office", href: "/category/study-office", image: "/images/craft-workshop.jpg", match: (p) => /study|office|desk|bookshelf|bookcase/.test(text(p)), inCircles: false },
  { slug: "coffee-tables", room: "living", label: "Coffee Tables", href: "/category/coffee-tables", image: "/images/plinth-table.jpg", match: (p) => !p.categories?.includes("outdoor") && !/outdoor|garden|patio|balcony/.test(text(p)) && /coffee table|centre table|center table/.test(text(p)) },
  // Page-level categories so /living, /bedroom, and /collections/{italian,malaysian,american} banners & info are editable in Admin → Categories
  { slug: "living", room: "living", label: "Living", href: "/living", image: "/images/living-banner-light.jpg", match: () => false, inCircles: false },
  { slug: "bedroom", room: "bedroom", label: "Bedroom", href: "/bedroom", image: "/images/bedroom-banner-light.jpg", match: () => false, inCircles: false },
  { slug: "international", room: "living", label: "International Collection", href: "/international", image: "/images/mf-showroom-warehouse.jpg", match: () => false, inCircles: false },
  { slug: "italian", room: "living", label: "Italian Collection", href: "/collections/italian", image: "/images/dining-sets-hq.jpg", match: () => false, inCircles: false },
  { slug: "malaysian", room: "living", label: "Malaysian Collection", href: "/collections/malaysian", image: "/images/bedroom-banner-light.jpg", match: () => false, inCircles: false },
  { slug: "american", room: "living", label: "American Collection", href: "/collections/american", image: "/images/american-banner-light.jpg", match: () => false, inCircles: false },
];

// Navbar groups by room; rooms with more than one category get a dropdown
export const ROOMS: { key: Room; label: string }[] = [
  { key: "living", label: "Living" },
  { key: "bedroom", label: "Bedroom" },
  { key: "mattresses", label: "Mattresses" },
  { key: "dining", label: "Dining" },
  { key: "study", label: "Study & Office" },
  { key: "outdoor", label: "Outdoor" },
  { key: "decor", label: "Decor" },
  { key: "furnishings", label: "Furnishings" },
];

