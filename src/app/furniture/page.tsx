import { permanentRedirect } from "next/navigation";

// Redirect old /furniture URL to /new-arrivals so bookmarks and links keep working
export default function OldFurnitureRedirect() {
  permanentRedirect("/new-arrivals");
}
