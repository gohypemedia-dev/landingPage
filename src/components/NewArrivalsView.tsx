"use client";

import React, { useMemo } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

import { AudoProductStage } from "@/components/AudoProductStage";
import { ShopShell } from "@/components/shop/ShopShell";
import { useCatalog } from "@/lib/catalog/context";
import { collectionProducts, findCollection, findProduct } from "@/lib/catalog/queries";
import { useSiteContent } from "@/lib/site-content/context";
import type { Product } from "@/types";

const MAX_PRODUCTS = 10;
const SECTION_KEYS = ["international", "living", "bedroom"] as const;

export const NewArrivalsView: React.FC = () => {
  const router = useRouter();
  const catalog = useCatalog();
  const { newArrivalsPage } = useSiteContent();

  const sections = useMemo(() => {
    return SECTION_KEYS.map((key) => {
      const cfg = newArrivalsPage[key];
      if (!cfg.enabled) return null;

      let items: Product[];
      if (cfg.productIds.length > 0) {
        items = cfg.productIds
          .map((id) => findProduct(catalog, id))
          .filter((p): p is Product => !!p)
          .slice(0, MAX_PRODUCTS);
      } else {
        items = collectionProducts(catalog, findCollection(catalog, key)).slice(0, MAX_PRODUCTS);
      }

      if (items.length === 0) return null;
      return {
        key,
        title: cfg.title,
        viewMoreHref: cfg.viewMoreHref || `/${key}`,
        products: items,
      };
    }).filter((s): s is NonNullable<typeof s> => !!s);
  }, [catalog, newArrivalsPage]);

  const title = newArrivalsPage.title || "New Arrivals";
  const heroImage = newArrivalsPage.heroImage || "/images/showroom-kurnool-main.jpg";

  return (
    <ShopShell>
      {({ currency, wishlistIds, toggleWishlist, addToEnquiry }) => (
        <>
          <div className="cl-no-crumbs-spacer" aria-hidden="true" />

          {/* Hero banner */}
          <section className="cl-hero">
            <div className="cl-hero-inner">
              <Image src={heroImage} alt={title} fill priority sizes="100vw" style={{ objectFit: "cover" }} />
              <h1 className="sr-only">{title}</h1>
            </div>
          </section>

          {/* 3 curated sections: International, Living, Bedroom (up to 10 products each) */}
          {sections.map((section) => (
            <AudoProductStage
              key={section.key}
              title={section.title}
              products={section.products}
              autoPlay
              autoPlayIntervalMs={1000}
              currency={currency}
              wishlistIds={wishlistIds}
              onToggleWishlist={toggleWishlist}
              onQuickView={(p) => router.push(`/product/${p.id}`)}
              onAddToCart={(prod, f) => addToEnquiry(prod, f)}
              viewMoreHref={section.viewMoreHref}
              viewMoreLabel="View All"
            />
          ))}
        </>
      )}
    </ShopShell>
  );
};
