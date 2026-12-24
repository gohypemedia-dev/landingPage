import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogEditor } from "@/components/admin/CatalogEditor";
import { collectionUsage } from "@/lib/catalog/collection-usage";
import { collectionProducts } from "@/lib/catalog/queries";
import { newCollectionInput, toCollectionInput } from "@/lib/catalog/schema";
import { getCatalogForAdmin } from "@/lib/server/catalog";
import { requireAdmin } from "@/lib/server/session";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Collection" };

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** /admin/collections/new creates a collection; any other slug edits that collection. */
export default async function CollectionEditorPage({ params }: Props) {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, { slug }, { catalog, updatedAt }] = await Promise.all([requireAdmin(), params, getCatalogForAdmin()]);

  const productOptions = catalog.products.map((p) => ({
    value: p.id,
    label: p.name,
    image: p.primaryImage,
    hint: [p.priceOnEnquiry ? "Price on enquiry" : inr.format(p.priceINR ?? 0), p.inStock ? "" : "Out of stock", p.subtitle]
      .filter(Boolean)
      .join(" · "),
  }));
  const collectionOptions = catalog.collections.map((c) => ({
    value: c.slug,
    label: c.title,
    // The row's flag if it has one, so the list looks like the page
    image: c.icon || c.heroImage,
    hint: `${c.href} · ${collectionProducts(catalog, c).length} product(s)`,
    href: `/admin/collections/${c.slug}`,
  }));

  const parentOptions = catalog.collections
    .filter((c) => c.layout === "collections" && c.slug !== slug)
    .map((c) => ({ slug: c.slug, title: c.title, href: c.href }));

  if (slug === "new") {
    const last = Math.max(0, ...catalog.collections.map((c) => c.position));
    return (
      <CatalogEditor
        key="new"
        kind="collection"
        originalKey={null}
        initial={newCollectionInput(last + 10)}
        productOptions={productOptions}
        collectionOptions={collectionOptions}
        parentOptions={parentOptions}
        initialParentSlugs={[]}
      />
    );
  }

  const collection = catalog.collections.find((c) => c.slug === slug);
  if (!collection) notFound();

  const initialParentSlugs = parentOptions
    .filter((p) => catalog.collections.find((c) => c.slug === p.slug)?.childSlugs.includes(slug))
    .map((p) => p.slug);

  return (
    <CatalogEditor
      key={slug}
      kind="collection"
      originalKey={slug}
      initial={toCollectionInput(collection)}
      productOptions={productOptions}
      collectionOptions={collectionOptions}
      parentOptions={parentOptions}
      initialParentSlugs={initialParentSlugs}
      usedOn={collectionUsage(catalog, collection)}
      updatedAt={updatedAt[`collection:${slug}`]}
      viewHref={collection.href}
    />
  );
}
