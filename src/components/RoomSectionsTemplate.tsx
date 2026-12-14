"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShopShell } from "@/components/shop/ShopShell";
import { AudoProductStage } from "@/components/AudoProductStage";
import { useCatalog } from "@/lib/catalog/context";
import { categoryProducts } from "@/lib/catalog/queries";

interface RoomSectionFaq {
  question: string;
  answer: string;
}

interface RoomSectionsTemplateProps {
  /** Menu group whose categories become the rows. */
  room: string;
  roomLabel: string;
  heroImage: string;
  /** Leave out products also listed in these categories (e.g. outdoor pieces on Living). */
  excludeProductCategories?: string[];
  seoFaqs?: RoomSectionFaq[];
}

export const RoomSectionsTemplate: React.FC<RoomSectionsTemplateProps> = ({
  room,
  roomLabel: displayName,
  heroImage,
  excludeProductCategories = [],
  seoFaqs,
}) => {
  const router = useRouter();
  const catalog = useCatalog();

  const sections = useMemo(() => {
    const excludedProdCats = new Set(excludeProductCategories);

    return catalog.categories
      .filter((c) => c.room === room)
      .map((cat) => {
        const items = categoryProducts(catalog, cat.slug).filter(
          (p) => !p.categories?.some((slug) => excludedProdCats.has(slug)),
        );
        return { category: cat, products: items };
      })
      .filter((s) => s.products.length > 0);
  }, [catalog, room, excludeProductCategories]);

  return (
    <ShopShell>
      {({ currency, wishlistIds, toggleWishlist, addToEnquiry }) => (
        <>
          <div className="cl-no-crumbs-spacer" aria-hidden="true" />

          {/* Hero banner */}
          <section className="cl-hero">
            <div className="cl-hero-inner">
              <Image src={heroImage} alt={displayName} fill priority sizes="100vw" style={{ objectFit: "cover" }} />
              <h1 className="sr-only">{displayName}</h1>
            </div>
          </section>

          {/* Edge-to-edge auto-scrolling carousel sections (same as homepage rows) */}
          {sections.map(({ category, products }) => (
            <AudoProductStage
              key={category.slug}
              title={category.label}
              products={products}
              autoPlay
              autoPlayIntervalMs={1000}
              currency={currency}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              onQuickView={(p) => router.push(`/product/${p.id}`)}
              onAddToCart={(prod, f) => addToEnquiry(prod, f)}
              viewMoreHref={category.href}
              viewMoreLabel="View All"
            />
          ))}

          {/* Optional FAQs */}
          {seoFaqs && seoFaqs.length > 0 && (
            <section className="cl-faq-section" aria-label={`${displayName} FAQs`}>
              <div className="cl-faq-inner">
                <h2 className="cl-faq-title">{displayName} — Frequently Asked Questions</h2>
                <div className="cl-faq-list">
                  {seoFaqs.map((faq, i) => (
                    <details key={i} className="cl-faq-item">
                      <summary>{faq.question}</summary>
                      <p>{faq.answer}</p>
                    </details>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </ShopShell>
  );
};
