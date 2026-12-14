"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ShopShell } from "@/components/shop/ShopShell";
import { AudoProductStage } from "@/components/AudoProductStage";
import { useCatalog } from "@/lib/catalog/context";
import { childCollections, collectionProducts, findCollection } from "@/lib/catalog/queries";

interface FaqItem {
  question: string;
  answer: string;
}

const COUNTRIES = ["italian", "malaysian", "american"] as const;
const isCountry = (slug: string): slug is (typeof COUNTRIES)[number] => (COUNTRIES as readonly string[]).includes(slug);

// Drawn flags for the built-in country collections when no row icon is set
const CountryFlag: React.FC<{ country: "italian" | "malaysian" | "american" }> = ({ country }) => {
  const style: React.CSSProperties = {
    width: "34px",
    height: "22px",
    display: "block",
    flexShrink: 0,
    transform: country === "american" ? "translateY(3px)" : "translateY(2px)",
  };

  if (country === "italian") {
    return (
      <svg viewBox="0 0 3 2" preserveAspectRatio="none" style={style} aria-hidden="true">
        <rect width="1" height="2" x="0" fill="#009246" />
        <rect width="1" height="2" x="1" fill="#FFFFFF" />
        <rect width="1" height="2" x="2" fill="#CE2B37" />
      </svg>
    );
  }

  if (country === "malaysian") {
    return <img src="/images/flag-malaysia.png" alt="" style={{ ...style, width: "40px", height: "20px", objectFit: "contain" }} aria-hidden="true" />;
  }

  return (
    <svg viewBox="0 0 26 14" preserveAspectRatio="none" style={style} aria-hidden="true">
      <rect width="26" height="14" fill="#FFFFFF" />
      {[0, 2, 4, 6, 8, 10, 12].map((y) => (
        <rect key={y} y={y} width="26" height="1.08" fill="#B22234" />
      ))}
      <rect width="11" height="7.5" fill="#3C3B6E" />
      {[1.5, 3.7, 5.9].map((cy) =>
        [1.8, 4.2, 6.6, 9].map((cx) => (
          <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="0.45" fill="#FFFFFF" />
        )),
      )}
    </svg>
  );
};

/** A collection laid out as "rows of other collections" (e.g. International → Italian, Malaysian, American). */
export const InternationalSectionsView: React.FC<{
  slug: string;
  seoFaqs?: FaqItem[];
}> = ({ slug, seoFaqs }) => {
  const router = useRouter();
  const catalog = useCatalog();
  const collection = findCollection(catalog, slug);
  const title = collection?.title ?? "";

  const sections = useMemo(
    () =>
      childCollections(catalog, findCollection(catalog, slug))
        .map((child) => ({ child, products: collectionProducts(catalog, child) }))
        .filter((s) => s.products.length > 0),
    [catalog, slug],
  );

  return (
    <ShopShell>
      {({ currency, wishlistIds, toggleWishlist, addToEnquiry }) => (
        <>
          <div className="cl-no-crumbs-spacer" aria-hidden="true" />

          {/* Hero banner */}
          <section className="cl-hero">
            <div className="cl-hero-inner">
              {collection?.heroImage && (
                <Image src={collection.heroImage} alt={title} fill priority sizes="100vw" style={{ objectFit: "cover" }} />
              )}
              <h1 className="sr-only">{title}</h1>
            </div>
          </section>

          {/* Edge-to-edge 1-second auto-scrolling rows, one per collection */}
          {sections.map(({ child, products }) => (
            <AudoProductStage
              key={child.slug}
              title={child.title}
              titlePrefix={
                child.icon ? (
                  <img
                    src={child.icon}
                    alt=""
                    style={{ width: "36px", height: "22px", objectFit: "cover", borderRadius: "2px", flexShrink: 0 }}
                    aria-hidden="true"
                  />
                ) : isCountry(child.slug) ? (
                  <CountryFlag country={child.slug} />
                ) : undefined
              }
              products={products}
              autoPlay
              autoPlayIntervalMs={1000}
              currency={currency}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              onQuickView={(p) => router.push(`/product/${p.id}`)}
              onAddToCart={(prod, f) => addToEnquiry(prod, f)}
              viewMoreHref={child.href}
              viewMoreLabel="View All"
            />
          ))}

          {seoFaqs && seoFaqs.length > 0 && (
            <section className="cl-faq-section" aria-label={`${title} FAQs`}>
              <div className="cl-faq-inner">
                <h2 className="cl-faq-title">{title} — Frequently Asked Questions</h2>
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
