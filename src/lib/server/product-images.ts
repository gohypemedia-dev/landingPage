import "server-only";

import fs from "node:fs";
import path from "node:path";
import { cacheLife } from "next/cache";

/**
 * Reads extra product photos from `public/images/products/<product-id>/`
 * (sorted by file name). `"feature-1.jpg"` … `"feature-4.jpg"` illustrate
 * Key Features; everything else joins the product gallery when `galleryImages`
 * has not been saved in the database.
 */
export async function getProductFolderImages(id: string): Promise<{ gallery: string[]; features: string[] }> {
  "use cache";
  cacheLife("max");
  const dir = path.join(process.cwd(), "public", "images", "products", id);
  let files: string[] = [];
  try {
    files = fs
      .readdirSync(dir)
      .filter((f) => /\.(jpe?g|png|webp|avif)$/i.test(f))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  } catch {
    // No folder for this product
  }
  const url = (f: string) => `/images/products/${id}/${encodeURIComponent(f)}`;
  const isFeature = (f: string) => /^feature-\d+\./i.test(f);
  return {
    gallery: files.filter((f) => !isFeature(f)).map(url),
    features: files.filter(isFeature).map(url),
  };
}
