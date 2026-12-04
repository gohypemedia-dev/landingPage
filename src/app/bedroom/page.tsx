import type { Metadata } from "next";
import { RoomSectionsTemplate } from "@/components/RoomSectionsTemplate";

export const metadata: Metadata = {
  title: "Bedroom Furniture in Kurnool | Beds, Cots, Wardrobes & Dressing Tables — Mallikarjuna Furniture World",
  description:
    "Explore the complete Bedroom furniture collection in Kurnool: solid teakwood beds & hydraulic cots, sliding & cane wardrobes, and designer dressing tables.",
};

export default function BedroomPage() {
  return (
    <RoomSectionsTemplate
      roomSlug="bedroom"
      roomLabel="Bedroom"
      heroImage="/images/bedroom-banner-light.jpg"
    />
  );
}
