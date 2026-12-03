import type { Metadata } from "next";
import { CategoryLandingTemplate } from "@/components/CategoryLandingTemplate";
import { getCatalog } from "@/lib/server/catalog";
import { categoryProducts } from "@/lib/catalog/queries";
import { DEFAULT_CATALOG } from "@/lib/catalog/defaults";

export const metadata: Metadata = {
  title: "Home Theatres in Kurnool | Motorized Cinema Recliners & Loungers — Mallikarjuna Furniture World",
  description:
    "Explore luxury home theatre seating in Kurnool at Mallikarjuna Furniture World. Motorized zero-gravity cinema rows, German OKIN actuators, cup-holder consoles & custom configurations.",
};

export default async function HomeTheatresKurnoolPage() {
  const theatreTiles: any[] = [];
  const liveProducts = categoryProducts(await getCatalog(), "home-theatres");
  const theatreProducts =
    liveProducts.length > 0
      ? liveProducts
      : categoryProducts(DEFAULT_CATALOG, "home-theatres");

  const faqs = [
    {
      question: "Can I customize the number of seats and row layout for my home theatre in Kurnool?",
      answer:
        "Yes, absolutely. At Mallikarjuna Furniture World, our home theatre seating can be configured as 2-seater loveseats, 3-seater straight or curved cinema rows, or multi-row setups with console armrests, cup holders, and storage compartments tailored to your media room.",
    },
    {
      question: "What motor and mechanism are used in your home theatre recliners?",
      answer:
        "We use original German OKIN whisper-quiet linear actuator motors (under 45 dB) with zero-gravity reclining, integrated USB-A/USB-C fast charging ports, and a 5-year mechanism & motor warranty.",
    },
    {
      question: "Do you offer delivery and installation for home theatre seating in Kurnool?",
      answer:
        "Yes. Our team provides white-glove delivery, full assembly, power & motor testing, and in-room alignment across Kurnool, Nandyal, Dhone, and surrounding Rayalaseema districts.",
    },
  ];

  return (
    <CategoryLandingTemplate
      categorySlug="home-theatres-kurnool"
      categoryName="Home Theatres"
      subheading="HOME THEATRES · MOTORIZED CINEMA COLLECTION"
      heading="Discover Home Theatres for Private Cinema Comfort"
      introduction="Elevate every movie night with motorized zero-gravity cinema rows, whisper-quiet German OKIN actuators, chilled cup-holder consoles, and breathable leatherette—custom-crafted for modern Kurnool media rooms."
      filterCategoryKey="home-theatres"
      heroImage="/images/recliners-kurnool-hero.jpg"
      products={theatreProducts}
      categoryTiles={theatreTiles}
      seoFaqs={faqs}
      hideBreadcrumb
      hideCount
    />
  );
}
