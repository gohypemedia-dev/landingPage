import type { Metadata } from "next";
import { CategoryLandingTemplate } from "@/components/CategoryLandingTemplate";
import { getCatalog } from "@/lib/server/catalog";

export const metadata: Metadata = {
  title: "Living Room Furniture in Kurnool | Sofas, Recliners, Home Theatres, Chairs & Coffee Tables — Mallikarjuna Furniture World",
  description:
    "Explore the complete Living Room furniture collection in Kurnool: luxury sofas, motorized recliners, home theatre rows, designer chairs, and marble coffee tables.",
};

export default async function LivingPage() {
  const catalog = await getCatalog();
  const PAGE_ONLY = new Set(["living", "italian", "italian-collection", "malaysian", "malaysian-collection", "american", "american-collection"]);
  const PAGE_ONLY_HREFS = new Set(["/living", "/collections/italian", "/collections/malaysian", "/collections/american"]);
  const livingCategories = catalog.categories
    .filter((c) => c.room === "living" && !PAGE_ONLY.has(c.slug) && !PAGE_ONLY_HREFS.has(c.href))
    .map((c) => ({ slug: c.slug, label: c.label, image: c.image }));
  const livingSlugs = new Set(livingCategories.map((c) => c.slug));

  const livingProducts = catalog.products.filter(
    (p) =>
      !p.categories?.includes("outdoor") &&
      p.categories?.some((slug) => livingSlugs.has(slug)),
  );

  const faqs = [
    {
      question: "What living room furniture categories are available at Mallikarjuna Furniture World Kurnool?",
      answer:
        "Our Living Room collection includes Luxury Sofas & Sectionals, Motorized Zero-Gravity Recliners, Home Theatre Cinema Rows, Designer Accent Chairs, and Monolithic Marble & Teak Coffee Tables.",
    },
    {
      question: "Can I customize sofa sizes, recliner upholstery, and table dimensions?",
      answer:
        "Yes. Every living room piece can be tailored to your floor plan with over 120+ stain-resistant European fabrics, bouclés, Nappa air-leatherettes, and Grade-A Burma teakwood finishes.",
    },
    {
      question: "Do you provide delivery and installation across Kurnool?",
      answer:
        "Yes, we offer white-glove delivery, in-room assembly, and motorized recliner testing across Kurnool, Nandyal, Dhone, and surrounding Rayalaseema districts.",
    },
  ];

  return (
    <CategoryLandingTemplate
      categorySlug="living"
      categoryName="Living"
      subheading="LIVING · THE COMPLETE COLLECTION"
      heading="Discover Living Room Furniture"
      introduction="From sculptural curved sofas and whisper-quiet German motorized recliners to private home theatre seating, accent chairs, and stone coffee tables—crafted for timeless Kurnool living."
      products={livingProducts}
      heroImage="/images/living-banner-light.jpg"
      categoryTiles={[]}
      seoFaqs={faqs}
      hideBreadcrumb
      showCategoryFilter
      showCategoryCircles
      categoryFilterItems={livingCategories}
    />
  );
}
