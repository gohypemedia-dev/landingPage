import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogEditor } from "@/components/admin/CatalogEditor";
import { newProductInput, toProductInput } from "@/lib/catalog/schema";
import { collectionProducts, findProduct } from "@/lib/catalog/queries";
import { getCatalogForAdmin } from "@/lib/server/catalog";
import { requireAdmin } from "@/lib/server/session";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Product" };

const HOMEPAGE_ROWS = [
  { slug: "new-designs", fallbackLabel: "New Designs" },
  { slug: "best-sellers", fallbackLabel: "Best Sellers" },
  { slug: "online-exclusive", fallbackLabel: "Online Exclusive" },
];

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
  const homepageOptions = HOMEPAGE_ROWS.map(({ slug, fallbackLabel }) => ({
    slug,
    label: catalog.collections.find((c) => c.slug === slug)?.title || fallbackLabel,
  }));

  if (id === "new") {
    return (
      <CatalogEditor
        key="new"
        kind="product"
        originalKey={null}
        initial={newProductInput()}
        categoryOptions={categoryOptions}
        homepageOptions={homepageOptions}
        initialHomepageSlugs={[]}
      />
    );
  }

  const product = findProduct(catalog, id);
  if (!product) notFound();

  const initial = toProductInput(product);
  const initialHomepageSlugs = HOMEPAGE_ROWS.filter(({ slug }) => {
    const col = catalog.collections.find((c) => c.slug === slug);
    return col ? collectionProducts(catalog, col).some((p) => p.id === id) : false;
  }).map(({ slug }) => slug);

  return (
    <CatalogEditor
      // Remount when switching products so the form state resets.
      key={id}
      kind="product"
      originalKey={id}
      initial={initial}
      categoryOptions={categoryOptions}
      homepageOptions={homepageOptions}
      initialHomepageSlugs={initialHomepageSlugs}
      updatedAt={updatedAt[`product:${id}`]}
    />
  );
}
