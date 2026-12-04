import type { Metadata } from "next";
import { RoomSectionsTemplate } from "@/components/RoomSectionsTemplate";

export const metadata: Metadata = {
  title: "Living Room Furniture in Kurnool | Sofas, Recliners, Home Theatres, Chairs & Coffee Tables — Mallikarjuna Furniture World",
  description:
    "Explore the complete Living Room furniture collection in Kurnool: luxury sofas, motorized recliners, home theatre rows, designer chairs, and marble coffee tables.",
};

export default function LivingPage() {
  return (
    <RoomSectionsTemplate
      roomSlug="living"
      roomLabel="Living"
      heroImage="/images/living-banner-light.jpg"
      excludeCategorySlugs={[
        "italian",
        "italian-collection",
        "malaysian",
        "malaysian-collection",
        "american",
        "american-collection",
      ]}
      excludeCategoryHrefs={[
        "/collections/italian",
        "/collections/malaysian",
        "/collections/american",
      ]}
      excludeProductCategories={["outdoor"]}
    />
  );
}
