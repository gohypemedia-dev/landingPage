import type { Metadata } from "next";
import Link from "next/link";

import { ImportNotice, ProductsTable, type HomepageSectionMeta } from "@/components/admin/CatalogTables";
import { collectionProducts, findCollection } from "@/lib/catalog/queries";
import { getCatalogForAdmin } from "@/lib/server/catalog";
import { requireAdmin } from "@/lib/server/session";

export const metadata: Metadata = { title: "Products" };

const HOMEPAGE_SECTIONS: { slug: string; fallbackLabel: string }[] = [
  { slug: "new-designs", fallbackLabel: "New Designs" },
  { slug: "best-sellers", fallbackLabel: "Best Sellers" },
  { slug: "online-exclusive", fallbackLabel: "Online Exclusive" },
];

export default async function ProductsPage() {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, { catalog, imported, productCreatedAt }] = await Promise.all([requireAdmin(), getCatalogForAdmin()]);
  const internationalLabels = Object.fromEntries(
    catalog.collections
      .filter((c) => c.slug === "italian" || c.slug === "malaysian" || c.slug === "american")
      .map((c) => [c.slug, c.title]),
  );
  const categoryLabels = {
    ...Object.fromEntries(catalog.categories.map((c) => [c.slug, c.label])),
    ...internationalLabels,
  };

  const homepageSections: HomepageSectionMeta[] = HOMEPAGE_SECTIONS.map(({ slug, fallbackLabel }) => {
    const col = findCollection(catalog, slug);
    const liveItems = col ? collectionProducts(catalog, col) : [];
    const pinnedIds = col?.productIds ?? [];
    const isManual = col?.source === "manual";
    const activeIds = isManual
      ? liveItems.map((p) => p.id)
      : col && col.limit > 0
        ? liveItems.map((p) => p.id)
        : [...new Set([...pinnedIds, ...liveItems.slice(0, 12).map((p) => p.id)])];
    return {
      slug,
      label: col?.title || fallbackLabel,
      source: col?.source ?? "manual",
      limit: col?.limit ?? 0,
      pinnedIds,
      activeIds,
    };
  });

  return (
    <>
      <header className="adm-page-head">
        <div>
          <h1>Products</h1>
          <p className="adm-muted">
            Add, edit or remove products, and use the <strong>Homepage</strong> tags to manage <strong>New Designs</strong>,{" "}
            <strong>Best Sellers</strong> and <strong>Online Exclusive</strong>.
          </p>
        </div>
        <Link href="/admin/products/new" className="adm-btn adm-btn--primary">
          + Add product
        </Link>
      </header>

      {!imported && <ImportNotice />}

      <ProductsTable
        categoryLabels={categoryLabels}
        homepageSections={homepageSections}
        rows={[...catalog.products]
          .sort((a, b) => (productCreatedAt[b.id] ?? 0) - (productCreatedAt[a.id] ?? 0))
          .map((p) => ({
          id: p.id,
          name: p.name,
          image: p.primaryImage,
          type: p.category,
          categories: p.categories ?? [],
          priceINR: p.priceINR ?? 0,
          compareAtPriceINR: p.compareAtPriceINR ?? 0,
          priceOnEnquiry: p.priceOnEnquiry ?? false,
          inStock: p.inStock,
          featured: p.featured ?? false,
        }))}
      />
    </>
  );
}
