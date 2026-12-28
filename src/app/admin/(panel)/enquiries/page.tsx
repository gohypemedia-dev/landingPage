import type { Metadata } from "next";

import { EnquiriesTable, type EnquiryProductRef } from "@/components/admin/EnquiriesTable";
import { getEnquiriesForAdmin } from "@/lib/server/admin-stats";
import { getCatalogForAdmin } from "@/lib/server/catalog";
import { requireAdmin } from "@/lib/server/session";

export const metadata: Metadata = { title: "Enquiries" };

export default async function EnquiriesPage() {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, rows, { catalog }] = await Promise.all([
    requireAdmin(),
    getEnquiriesForAdmin(),
    getCatalogForAdmin(),
  ]);

  const products: EnquiryProductRef[] = catalog.products.map((p) => ({
    id: p.id,
    name: p.name,
    image: p.primaryImage,
    priceINR: p.priceINR ?? 0,
  }));

  return (
    <>
      <header className="adm-page-head">
        <div>
          <h1>Enquiries</h1>
          <p className="adm-muted">
            Inquiry form submissions and WhatsApp messages sent from the website. Tap a phone number to reply on WhatsApp.
          </p>
        </div>
      </header>
      <EnquiriesTable initial={rows} products={products} />
    </>
  );
}
