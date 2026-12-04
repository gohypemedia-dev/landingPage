import type { Metadata } from "next";
import { InternationalSectionsView } from "@/components/InternationalSectionsView";

export const metadata: Metadata = {
  title: "International Furniture Collection in Kurnool | Italian, Malaysian & American — Mallikarjuna Furniture World",
  description:
    "Explore our International furniture collections in Kurnool: sculpted Italian marble & European silhouettes, Malaysian solid hardwood craft, and plush American recliners & lounges.",
};

export default function InternationalPage() {
  return <InternationalSectionsView heroImage="/images/mf-showroom-warehouse.jpg" />;
}
