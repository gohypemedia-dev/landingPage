import type { Metadata } from "next";
import { InternationalSectionsView } from "@/components/InternationalSectionsView";
import { getCatalog } from "@/lib/server/catalog";
import { getSiteContent } from "@/lib/server/site-content";

export async function generateMetadata(): Promise<Metadata> {
  const [{ internationalPage }, catalog] = await Promise.all([getSiteContent(), getCatalog()]);
  const cat = catalog.categories.find((c) => c.slug === "international");
  const title = cat?.label || internationalPage.title;
  return {
    title: `${title} | Italian, Malaysian & American — Mallikarjuna Furniture World`,
    description:
      cat?.description ||
      "Explore our International furniture collections in Kurnool: sculpted Italian marble & European silhouettes, Malaysian solid hardwood craft, and plush American recliners & lounges.",
  };
}

export default async function InternationalPage() {
  const [{ internationalPage }, catalog] = await Promise.all([getSiteContent(), getCatalog()]);
  const cat = catalog.categories.find((c) => c.slug === "international");
  const heroImage = cat?.image || internationalPage.heroImage;
  return <InternationalSectionsView heroImage={heroImage} sectionsConfig={internationalPage.sections} />;
}
