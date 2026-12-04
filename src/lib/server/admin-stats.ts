import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getPrisma } from "@/lib/server/db";
import { isDatabaseConfigured } from "@/lib/server/env";

export const ADMIN_ENQUIRIES_TAG = "admin-enquiries";
export const ADMIN_MEDIA_TAG = "admin-media";

export async function getNewEnquiriesCount(): Promise<number> {
  "use cache";
  cacheTag(ADMIN_ENQUIRIES_TAG);
  if (!isDatabaseConfigured()) {
    cacheLife("minutes");
    return 0;
  }
  cacheLife("max");
  return getPrisma().enquiry.count({ where: { status: "NEW" } });
}

export async function getMediaAssetCount(): Promise<number> {
  "use cache";
  cacheTag(ADMIN_MEDIA_TAG);
  if (!isDatabaseConfigured()) {
    cacheLife("minutes");
    return 0;
  }
  cacheLife("max");
  return getPrisma().mediaAsset.count();
}
