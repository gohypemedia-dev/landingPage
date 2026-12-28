import type { Metadata } from "next";

import { EnquiriesTable } from "@/components/admin/EnquiriesTable";
import { getEnquiriesForAdmin } from "@/lib/server/admin-stats";
import { requireAdmin } from "@/lib/server/session";

export const metadata: Metadata = { title: "Enquiries" };

export default async function EnquiriesPage() {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, rows] = await Promise.all([requireAdmin(), getEnquiriesForAdmin()]);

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
      <EnquiriesTable initial={rows} />
    </>
  );
}
