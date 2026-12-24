import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

import { AboutEditor } from "@/components/admin/AboutEditor";
import { NewArrivalsEditor } from "@/components/admin/NewArrivalsEditor";
import { SectionEditor, type QuickPresetOption } from "@/components/admin/SectionEditor";
import { categoryProducts, childCollections, collectionProducts, findCollection } from "@/lib/catalog/queries";
import { getCatalog, getCatalogForAdmin } from "@/lib/server/catalog";
import { getSiteContentForAdmin } from "@/lib/server/site-content";
import { isSiteContentKey, sectionHome, SITE_CONTENT_SECTIONS } from "@/lib/site-content/schema";
import { requireAdmin } from "@/lib/server/session";

type Props = { params: Promise<{ section: string }> };

export function generateStaticParams() {
  return SITE_CONTENT_SECTIONS.map((s) => ({ section: s.key }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  return { title: SITE_CONTENT_SECTIONS.find((s) => s.key === section)?.title ?? "Section" };
}

export default async function SectionPage({ params }: Props) {
  // Checked here, not only in the layout: layouts do not re-run on navigation, so each page guards its own data.
  const [, { section }, { content, status }] = await Promise.all([requireAdmin(), params, getSiteContentForAdmin()]);
  // The International page is now edited as a collection.
  if (section === "internationalPage") redirect("/admin/collections/international");
  const meta = SITE_CONTENT_SECTIONS.find((s) => s.key === section);
  // Only sections with a place on the site can be edited.
  if (!isSiteContentKey(section) || !meta) notFound();

  if (section === "showroomPage") {
    return <AboutEditor initial={content.showroomPage} status={status.showroomPage ?? null} />;
  }

  if (section === "newArrivalsPage") {
    const catalog = await getCatalog();
    const products = catalog.products.map((p) => ({
      id: p.id,
      name: p.name,
      subtitle: p.subtitle,
      image: p.primaryImage,
      priceINR: p.priceOnEnquiry ? 0 : (p.priceINR ?? Math.round(p.priceUSD * 83.5)),
      categories: p.categories ?? [],
    }));
    const categories = catalog.categories.map((c) => ({
      slug: c.slug,
      label: c.label,
    }));
    const defaultIdsBySection = {
      international: collectionProducts(catalog, findCollection(catalog, "international")).map((p) => p.id),
      living: collectionProducts(catalog, findCollection(catalog, "living")).map((p) => p.id),
      bedroom: collectionProducts(catalog, findCollection(catalog, "bedroom")).map((p) => p.id),
    };
    const groupsBySection = {
      international: childCollections(catalog, findCollection(catalog, "international")).map((col) => ({
        slug: col.slug,
        label: col.title,
        productIds: collectionProducts(catalog, col).map((p) => p.id),
      })),
      living: catalog.categories
        .filter((c) => c.room === "living")
        .map((c) => ({
          slug: c.slug,
          label: c.label,
          productIds: categoryProducts(catalog, c.slug).map((p) => p.id),
        })),
      bedroom: catalog.categories
        .filter((c) => c.room === "bedroom")
        .map((c) => ({
          slug: c.slug,
          label: c.label,
          productIds: categoryProducts(catalog, c.slug).map((p) => p.id),
        })),
    };
    return (
      <NewArrivalsEditor
        initial={content.newArrivalsPage}
        status={status.newArrivalsPage ?? null}
        products={products}
        categories={categories}
        defaultIdsBySection={defaultIdsBySection}
        groupsBySection={groupsBySection}
      />
    );
  }

  let quickPresets: QuickPresetOption[] | undefined;
  if (section === "popularCategories") {
    const { catalog } = await getCatalogForAdmin();
    quickPresets = [
      ...catalog.categories.map((c) => ({
        label: c.label,
        href: c.href,
        image: c.image,
        kind: "Category" as const,
      })),
      ...catalog.collections.map((c) => ({
        label: c.menuLabel || c.title,
        href: c.href,
        image: c.heroImage,
        kind: "Collection" as const,
      })),
    ];
  }

  return (
    <SectionEditor
      // Remount when switching sections so the form state resets.
      key={section}
      sectionKey={section}
      title={meta.title}
      description={meta.description}
      initial={content[section]}
      status={status[section] ?? null}
      siteWide={meta.siteWide}
      back={meta.siteWide ? null : sectionHome(section)}
      quickPresets={quickPresets}
    />
  );
}
