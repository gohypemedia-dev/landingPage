import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CatalogEditor } from "@/components/admin/CatalogEditor";
import { newCategoryInput, toCategoryInput } from "@/lib/catalog/schema";
import { categoryProducts } from "@/lib/catalog/queries";
import { getCatalogForAdmin } from "@/lib/server/catalog";
import { requireAdmin } from "@/lib/server/session";

type Props = { params: Promise<{ slug: string }> };

export const metadata: Metadata = { title: "Category" };

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

/** /admin/categories/new creates a category; any other slug edits that category. */
export default async function CategoryEditorPage({ params }: Props) {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, { slug }, { catalog, updatedAt }] = await Promise.all([requireAdmin(), params, getCatalogForAdmin()]);

  const productOptions = catalog.products.map((p) => ({
    value: p.id,
    label: p.name,
    image: p.primaryImage,
    hint: [p.priceOnEnquiry ? "Price on enquiry" : inr.format(p.priceINR ?? 0), p.inStock ? "" : "Out of stock", p.subtitle]
      .filter(Boolean)
      .join(" · "),
    href: `/admin/products/${p.id}`,
  }));

  if (slug === "new") {
    const last = Math.max(0, ...catalog.categories.map((c) => c.position));
    return (
      <CatalogEditor
        key="new"
        kind="category"
        originalKey={null}
        initial={newCategoryInput(last + 10)}
        productCount={0}
        productOptions={productOptions}
        initialProductIds={[]}
      />
    );
  }

  const category = catalog.categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const prods = categoryProducts(catalog, slug);

  return (
    <CatalogEditor
      key={slug}
      kind="category"
      originalKey={slug}
      initial={toCategoryInput(category)}
      productCount={prods.length}
      products={prods}
      productOptions={productOptions}
      initialProductIds={prods.map((p) => p.id)}
      updatedAt={updatedAt[`category:${slug}`]}
      viewHref={category.href}
    />
  );
}
