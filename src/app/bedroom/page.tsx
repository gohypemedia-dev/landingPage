import type { Metadata } from "next";
import { CategoryLandingTemplate } from "@/components/CategoryLandingTemplate";
import { getCatalog } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Bedroom Furniture in Kurnool | Beds, Cots, Wardrobes & Dressing Tables — Mallikarjuna Furniture World",
  description:
    "Explore the complete Bedroom furniture collection in Kurnool: solid teakwood beds & hydraulic cots, sliding & cane wardrobes, and designer dressing tables.",
};

export default async function BedroomPage() {
  const catalog = await getCatalog();
  const bedroomCategories = catalog.categories
    .filter((c) => c.room === "bedroom" && c.slug !== "bedroom")
    .map((c) => ({ slug: c.slug, label: c.label, image: c.image }));
  const bedroomSlugs = new Set(bedroomCategories.map((c) => c.slug));

  const bedroomProducts = catalog.products.filter(
    (p) => p.categories?.some((slug) => bedroomSlugs.has(slug)),
  );

  const faqs = [
    {
      question: "What bedroom furniture categories are available at Mallikarjuna Furniture World Kurnool?",
      answer:
        "Our Bedroom collection includes Solid Teakwood & Hydraulic Storage Beds & Cots, Sliding & Cane-Panel Wardrobes, and Fluted Marble & Teak Dressing Tables.",
    },
    {
      question: "Can I customize bed sizes, storage, and wardrobe dimensions?",
      answer:
        "Yes. We craft King, Queen, and custom-dimension cots with hydraulic or box storage, alongside modular and solid-wood wardrobes tailored to your room layout.",
    },
    {
      question: "Do you provide delivery and installation across Kurnool?",
      answer:
        "Yes, we provide white-glove delivery and full on-site assembly across Kurnool, Nandyal, Dhone, and surrounding Rayalaseema districts.",
    },
  ];

  return (
    <CategoryLandingTemplate
      categorySlug="bedroom"
      categoryName="Bedroom"
      subheading="BEDROOM · THE COMPLETE COLLECTION"
      heading="Discover Bedroom Furniture"
      introduction="From hand-seasoned Burma teakwood cots and hydraulic storage beds to architectural wardrobes and illuminated dressing tables—crafted for serene Kurnool bedrooms."
      products={bedroomProducts}
      heroImage="/images/bedroom-banner-light.jpg"
      categoryTiles={[]}
      seoFaqs={faqs}
      hideBreadcrumb
      showCategoryFilter
      showCategoryCircles
      categoryFilterItems={bedroomCategories}
    />
  );
}
