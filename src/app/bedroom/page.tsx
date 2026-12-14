import type { Metadata } from "next";
import { CollectionView } from "@/components/CollectionView";

export const metadata: Metadata = {
  title: "Bedroom Furniture in Kurnool | Beds, Cots, Wardrobes & Dressing Tables — Mallikarjuna Furniture World",
  description:
    "Explore the complete Bedroom furniture collection in Kurnool: solid teakwood beds & hydraulic cots, sliding & cane wardrobes, and designer dressing tables.",
};

// Edited in Admin → Collections → Bedroom
export default function BedroomPage() {
  return <CollectionView slug="bedroom" />;
}
