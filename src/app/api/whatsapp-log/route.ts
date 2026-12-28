import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";

import { ADMIN_ENQUIRIES_TAG } from "@/lib/server/admin-stats";
import { getPrisma } from "@/lib/server/db";
import { isDatabaseConfigured } from "@/lib/server/env";

const payloadSchema = z.object({
  source: z.string().trim().min(1).max(120),
  message: z.string().trim().max(2000),
  pagePath: z.string().trim().max(280).optional(),
});

export async function POST(req: Request) {
  if (!isDatabaseConfigured()) {
    return new NextResponse(null, { status: 204 });
  }

  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const parsed = payloadSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const { source, message, pagePath } = parsed.data;
  const cleanPath = pagePath ? (pagePath.startsWith("/") ? pagePath : `/${pagePath}`) : "/";

  try {
    await getPrisma().enquiry.create({
      data: {
        name: "WhatsApp",
        phone: "—",
        category: source,
        requirement: message || "Opened WhatsApp chat",
        pagePath: `whatsapp:${cleanPath}`,
      },
    });
    try {
      revalidateTag(ADMIN_ENQUIRIES_TAG, { expire: 0 });
    } catch {
      // Ignore outside tag context
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[whatsapp-log] could not be saved", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
