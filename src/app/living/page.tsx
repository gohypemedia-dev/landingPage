import type { Metadata } from "next";
import { CollectionView } from "@/components/CollectionView";

export const metadata: Metadata = {
  title: "Living Room Furniture in Kurnool | Sofas, Recliners, Home Theatres, Chairs & Coffee Tables — Mallikarjuna Furniture World",
  description:
    "Explore the complete Living Room furniture collection in Kurnool: luxury sofas, motorized recliners, home theatre rows, designer chairs, and marble coffee tables.",
};

// Edited in Admin → Collections → Living
export default function LivingPage() {
  return <CollectionView slug="living" />;
}
