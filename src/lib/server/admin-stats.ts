import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { getPrisma } from "@/lib/server/db";
import { isDatabaseConfigured } from "@/lib/server/env";
import type { MediaItem } from "@/lib/media";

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

export async function getEnquiriesForAdmin() {
  "use cache";
  cacheTag(ADMIN_ENQUIRIES_TAG);
  if (!isDatabaseConfigured()) {
    cacheLife("minutes");
    return [];
  }
  cacheLife("max");
  const rows = await getPrisma().enquiry.findMany({
    orderBy: { createdAt: "desc" },
    take: 250,
    select: {
      id: true,
      name: true,
      phone: true,
      category: true,
      requirement: true,
      pagePath: true,
      status: true,
      createdAt: true,
    },
  });
  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function getMediaForAdmin(): Promise<MediaItem[]> {
  "use cache";
  cacheTag(ADMIN_MEDIA_TAG);
  if (!isDatabaseConfigured()) {
    cacheLife("minutes");
    return [];
  }
  cacheLife("max");
  const rows = await getPrisma().mediaAsset.findMany({
    orderBy: { createdAt: "desc" },
    take: 250,
    select: {
      id: true,
      url: true,
      kind: true,
      fileName: true,
      alt: true,
      size: true,
      createdAt: true,
    },
  });
  return rows.map((m) => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
  }));
}
