import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogEditor } from "@/components/admin/CatalogEditor";
import { newProductInput, toProductInput } from "@/lib/catalog/schema";
import { findProduct } from "@/lib/catalog/queries";
import { getCatalogForAdmin } from "@/lib/server/catalog";
import { requireAdmin } from "@/lib/server/session";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Product" };

/** /admin/products/new creates a product; any other id edits that product. */
export default async function ProductEditorPage({ params }: Props) {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, { id }, { catalog, updatedAt }] = await Promise.all([requireAdmin(), params, getCatalogForAdmin()]);
  const internationalOptions = catalog.collections
    .filter((c) => c.slug === "italian" || c.slug === "malaysian" || c.slug === "american")
    .map((c) => ({ value: c.slug, label: c.title }));
  const categoryOptions = [
    ...catalog.categories.map((c) => ({ value: c.slug, label: c.label })),
    ...internationalOptions,
  ];

  if (id === "new") {
    return <CatalogEditor key="new" kind="product" originalKey={null} initial={newProductInput()} categoryOptions={categoryOptions} />;
  }

  const product = findProduct(catalog, id);
  if (!product) notFound();

  const initial = toProductInput(product);

  return (
    <CatalogEditor
      // Remount when switching products so the form state resets.
      key={id}
      kind="product"
      originalKey={id}
      initial={initial}
      categoryOptions={categoryOptions}
      updatedAt={updatedAt[`product:${id}`]}
    />
  );
}
