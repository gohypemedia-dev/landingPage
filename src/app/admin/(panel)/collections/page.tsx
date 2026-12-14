import type { Metadata } from "next";
import Link from "next/link";

import { CollectionsTable } from "@/components/admin/CatalogTables";
import { collectionSummary, collectionUsage } from "@/lib/catalog/collection-usage";
import { collectionProducts } from "@/lib/catalog/queries";
import { getCatalogForAdmin } from "@/lib/server/catalog";
import { requireAdmin } from "@/lib/server/session";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, { catalog, collectionsSaved, collectionsReady }] = await Promise.all([requireAdmin(), getCatalogForAdmin()]);

  return (
    <>
      <header className="adm-page-head">
        <div>
          <h1>Collections</h1>
          <p className="adm-muted">
            Curated pages such as the International Collection, Living, Italian or Best Sellers. Unlike a category, you
            choose a collection’s products here, in your own order, or let them be picked automatically. A collection can
            also show other collections as rows (like International → Italian, Malaysian, American).
          </p>
        </div>
        <Link href="/admin/collections/new" className="adm-btn adm-btn--primary">
          + Add collection
        </Link>
      </header>

      {!collectionsReady ? (
        <p className="adm-alert adm-alert--error">
          The collections table doesn’t exist in the database yet, so changes can’t be saved. Run <code>npm run db:deploy</code>{" "}
          once, then reload this page. Until then the website shows the built-in collections below.
        </p>
      ) : (
        !collectionsSaved && (
          <p className="adm-alert adm-alert--info">
            The website is showing its built-in collections. They are copied into the database the first time you save,
            add or delete one, so nothing disappears.
          </p>
        )
      )}

      <CollectionsTable
        rows={catalog.collections.map((c) => ({
          slug: c.slug,
          title: c.title,
          image: c.heroImage,
          href: c.href,
          summary: collectionSummary(catalog, c, collectionProducts(catalog, c).length),
          usedOn: collectionUsage(catalog, c),
          position: c.position,
        }))}
      />
    </>
  );
}
