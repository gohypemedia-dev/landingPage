import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import { formatEnquiryRefId } from "@/lib/enquiry-ref";
import { getPrisma } from "@/lib/server/db";
import { isDatabaseConfigured } from "@/lib/server/env";
import type { MediaItem } from "@/lib/media";

export const ADMIN_ENQUIRIES_TAG = "admin-enquiries";
export const ADMIN_MEDIA_TAG = "admin-media";

export async function getNewEnquiriesCount(): Promise<number> {
  if (!isDatabaseConfigured()) return 0;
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
  if (!isDatabaseConfigured()) return [];
  const db = getPrisma();
  const [rows, orderedIds] = await Promise.all([
    db.enquiry.findMany({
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
    }),
    // Assign chronological customer sequence numbers across all enquiries (oldest = 1)
    db.enquiry.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      select: { id: true },
    }),
  ]);
  const seqById = new Map(orderedIds.map((r, i) => [r.id, i + 1]));
  return rows.map((r) => ({
    ...r,
    createdAt: r.createdAt.toISOString(),
    refId: formatEnquiryRefId(
      seqById.get(r.id) ?? 1,
      r.createdAt,
      Boolean(r.pagePath?.startsWith("whatsapp:")),
    ),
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
