import type { Metadata } from "next";
import { NewArrivalsView } from "@/components/NewArrivalsView";

export const metadata: Metadata = {
  title: "New Arrivals | All Furniture in Kurnool — Mallikarjuna Furniture World",
  description:
    "Explore our curated International, Living and Bedroom new arrivals at Mallikarjuna Furniture World in Kurnool. 15-year Burma teakwood guarantee.",
};

// Edited in Admin → New Arrivals (International, Living & Bedroom sections, up to 10 products each)
export default function AllFurniturePage() {
  return <NewArrivalsView />;
}
