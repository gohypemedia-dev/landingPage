"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Product } from "@/types";
import { SHOWROOM_INFO, formatPriceINR } from "@/data/products";
import { useCatalog } from "@/lib/catalog/context";
import { categoryProducts as productsInCategory } from "@/lib/catalog/queries";
import { ShopShell } from "@/components/shop/ShopShell";
import { ProductTile } from "@/components/shop/ProductTile";

export interface CategoryTile {
  title: string;
  countText: string;
  image: string;
  tag?: string;
}

export interface CategoryLandingProps {
  categorySlug: string;
  categoryName: string;
  heading: string;
  subheading: string;
  introduction: string;
  /** Category slug whose products to list (Admin → Products → "Show in categories"). */
  filterCategoryKey?: string;
  categoryTiles: CategoryTile[];
  seoFaqs?: { question: string; answer: string }[];
  /** Collection pages pass their own product list (kept in this order) and banner */
  products?: Product[];
  heroImage?: string;
  productImageFit?: "cover" | "contain";
  productImageOverride?: string;
  hideBreadcrumb?: boolean;
  hideCount?: boolean;
  showCategoryFilter?: boolean;
  categoryFilterItems?: { slug: string; label: string; image?: string }[];
  showCategoryCircles?: boolean;
}

// Banner image per category (fallback when no category photo is set in catalog)
const HERO_IMAGES: Record<string, string> = {
  sofas: "/images/mf-signature-curved-living.jpg",
  recliners: "/images/catalogue-recliner-featured.jpg",
  "home-theatres": "/images/recliners-kurnool-hero.jpg",
  beds: "/images/796767853_18093958568640692_8492671734547745348_n.webp",
  dining: "/images/dining-space.jpg",
  curtains: "/images/banner-living.jpg",
  mattresses: "/images/bedroom-space.jpg",
};
const DEFAULT_HERO = "/images/showroom-kurnool-main.jpg";

const PRICE_FILTERS = [
  { key: "all", label: "All Prices", test: () => true },
  { key: "u50", label: "Under ₹50,000", test: (n: number) => n < 50000 },
  { key: "50-100", label: "₹50,000 – ₹1,00,000", test: (n: number) => n >= 50000 && n <= 100000 },
  { key: "o100", label: "Above ₹1,00,000", test: (n: number) => n > 100000 },
];

const priceOf = (p: Product) => p.priceINR ?? p.priceUSD * 83.5;

export const CategoryLandingTemplate: React.FC<CategoryLandingProps> = ({
  categorySlug,
  categoryName,
  introduction,
  filterCategoryKey,
  seoFaqs,
  products,
  heroImage: heroOverride,
  productImageFit,
  productImageOverride,
  hideBreadcrumb = false,
  hideCount = false,
  showCategoryFilter = false,
  categoryFilterItems,
  showCategoryCircles = false,
}) => {
  const [priceFilter, setPriceFilter] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [sort, setSort] = useState("featured");
  const [inStockOnly, setInStockOnly] = useState(false);

  const catalog = useCatalog();
  const catalogCategory = useMemo(
    () =>
      catalog.categories.find(
        (c) =>
          (filterCategoryKey && c.slug === filterCategoryKey) ||
          c.href === `/${categorySlug}` ||
          c.slug === categorySlug ||
          (categorySlug && c.href === categorySlug),
      ),
    [catalog.categories, filterCategoryKey, categorySlug],
  );

  const displayCategoryName = catalogCategory?.label || categoryName;
  const baseName = displayCategoryName.replace(/^All\s+/i, "");
  const heroImage =
    catalogCategory?.image ||
    heroOverride ||
    (filterCategoryKey && HERO_IMAGES[filterCategoryKey]) ||
    DEFAULT_HERO;
  const categoryProducts = useMemo(
    () => products ?? (filterCategoryKey ? productsInCategory(catalog, filterCategoryKey) : catalog.products),
    [products, filterCategoryKey, catalog]
  );


  const gridProducts = useMemo(() => {
    const test = PRICE_FILTERS.find((f) => f.key === priceFilter)!.test;
    const list = categoryProducts.filter(
      (p) =>
        test(priceOf(p)) &&
        (!inStockOnly || p.inStock) &&
        (!showCategoryFilter || selectedCategory === "all" || p.categories?.includes(selectedCategory)),
    );
    if (sort === "price-asc") return [...list].sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === "price-desc") return [...list].sort((a, b) => priceOf(b) - priceOf(a));
    if (sort === "rating") return [...list].sort((a, b) => b.rating - a.rating);
    if (sort === "new") return [...list].sort((a, b) => b.year - a.year);
    if (products) return list; // collections keep their curated order
    return [...list].sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
  }, [products, categoryProducts, priceFilter, sort, inStockOnly, showCategoryFilter, selectedCategory]);

  return (
    <ShopShell>
      {({ currency, wishlistIds, toggleWishlist, addToEnquiry }) => (
        <>
          {/* Breadcrumb */}
          {!hideBreadcrumb ? (
            <nav aria-label="Breadcrumb" className="shop-crumbs">
              <Link href="/">Home</Link>
              <span aria-hidden="true">/</span>
              <span>{displayCategoryName}</span>
            </nav>
          ) : (
            <div className="cl-no-crumbs-spacer" aria-hidden="true" />
          )}

          {/* Hero banner */}
          <section className="cl-hero">
            <div className="cl-hero-inner">
              <Image src={heroImage} alt={displayCategoryName} fill priority sizes="100vw" style={{ objectFit: "cover" }} />
              {/* Banner is image-only; the title stays for search engines and screen readers */}
              <h1 className="sr-only">{displayCategoryName}</h1>
            </div>
          </section>

          {/* Optional category circles strip right below the banner (used on /living) */}
          {showCategoryCircles && (categoryFilterItems ?? catalog.categories).length > 0 && (
            <section className="cl-cat-circles-wrap" aria-label={`${baseName} categories`}>
              <ul className="cl-cat-circles">
                <li>
                  <button
                    type="button"
                    className={`cl-cat-circle-btn${selectedCategory === "all" ? " is-active" : ""}`}
                    onClick={() => setSelectedCategory("all")}
                  >
                    <span className="pc-circle">
                      <Image src={heroImage} alt={`All ${baseName}`} fill sizes="120px" style={{ objectFit: "cover" }} />
                    </span>
                    <span className="pc-label">All {baseName}</span>
                  </button>
                </li>
                {(categoryFilterItems ?? catalog.categories).map((cat) => (
                  <li key={cat.slug}>
                    <button
                      type="button"
                      className={`cl-cat-circle-btn${selectedCategory === cat.slug ? " is-active" : ""}`}
                      onClick={() => setSelectedCategory(cat.slug)}
                    >
                      <span className="pc-circle">
                        <Image
                          src={cat.image || heroImage}
                          alt={cat.label}
                          fill
                          sizes="120px"
                          style={{ objectFit: "cover" }}
                        />
                      </span>
                      <span className="pc-label">{cat.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* No products listed online yet: point to WhatsApp / showroom instead of an empty grid */}
          {categoryProducts.length === 0 && (
            <section className="cl-enquire">
              <h2 className="shop-h2">{baseName}</h2>
              <p>Our {baseName.toLowerCase()} range is available at our Kurnool showroom. Message us for designs, sizes and prices.</p>
              <a
                href={`https://wa.me/${SHOWROOM_INFO.whatsappNumber}?text=${encodeURIComponent(
                  `Hello Mallikarjuna Furniture World Kurnool, please share your ${baseName.toLowerCase()} designs and prices.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cd-btn cd-btn--whatsapp"
              >
                Send Inquiry
              </a>
            </section>
          )}

          {/* Full grid with filters */}
          {categoryProducts.length > 0 && (
            <section id="all-products" className="cl-all">
              <div className="cl-toolbar">
                <h2 className="shop-h2">All {baseName}</h2>
                <div className="cl-filters">
                  <div className="cl-chips" role="group" aria-label="Filter by price">
                    {PRICE_FILTERS.map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        className={priceFilter === f.key ? "is-active" : undefined}
                        onClick={() => setPriceFilter(f.key)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <label className="cl-check">
                    <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
                    In stock
                  </label>
                  <label className="cl-sort">
                    Sort by
                    <select value={sort} onChange={(e) => setSort(e.target.value)}>
                      <option value="featured">Recommended</option>
                      <option value="new">Newest</option>
                      <option value="price-asc">Price: Low to High</option>
                      <option value="price-desc">Price: High to Low</option>
                      <option value="rating">Top Rated</option>
                    </select>
                  </label>
                </div>
              </div>

              {showCategoryFilter && !showCategoryCircles && (categoryFilterItems ?? catalog.categories).length > 0 && (
                <div className="cl-chips" role="group" aria-label="Filter by category" style={{ marginBottom: "1rem" }}>
                  <button
                    type="button"
                    className={selectedCategory === "all" ? "is-active" : undefined}
                    onClick={() => setSelectedCategory("all")}
                  >
                    All Categories
                  </button>
                  {(categoryFilterItems ?? catalog.categories).map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      className={selectedCategory === cat.slug ? "is-active" : undefined}
                      onClick={() => setSelectedCategory(cat.slug)}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              )}

              {!hideCount && (
                <p className="cl-count">
                  Showing {gridProducts.length} of {categoryProducts.length} designs
                </p>
              )}

              {gridProducts.length > 0 ? (
                <div className="cl-grid">
                  {gridProducts.map((p) => {
                    const cardProduct = (productImageOverride && !p.primaryImage)
                      ? {
                        ...p,
                        primaryImage: productImageOverride,
                        hoverImage: undefined,
                        finishes: p.finishes.map((f, idx) => (idx === 0 ? { ...f, image: undefined } : f)),
                      }
                      : p;
                    return (
                      <ProductTile
                        key={p.id}
                        product={cardProduct}
                        currency={currency}
                        isWishlisted={wishlistIds.includes(p.id)}
                        onToggleWishlist={toggleWishlist}
                        onAddToCart={(prod, f) => addToEnquiry(prod, f)}
                        imageFit={productImageFit}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="cl-empty">
                  <p>No designs match these filters.</p>
                  <button type="button" onClick={() => { setPriceFilter("all"); setInStockOnly(false); }}>
                    Clear filters
                  </button>
                </div>
              )}
            </section>
          )}

          {/* SEO content, comparison table & FAQs */}
          <section className="cl-seo">
            <div className="container cl-seo-inner">
              <h2>{categoryName} Online in Kurnool</h2>
              <p>{introduction}</p>

              {categoryProducts.length > 0 && (
                <>
                  <h3>Which one is right for you?</h3>
                  <div className="cl-table-wrap">
                    <table className="cl-table">
                      <thead>
                        <tr>
                          <th>Design</th>
                          <th>Best For</th>
                          <th>Price</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categoryProducts.map((p) => (
                          <tr key={p.id}>
                            <td>
                              <Link href={`/product/${p.id}`}>{p.name}</Link>
                            </td>
                            <td>{p.subtitle}</td>
                            <td>{p.priceOnEnquiry ? `From ${formatPriceINR(priceOf(p))}` : formatPriceINR(priceOf(p))}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {seoFaqs && seoFaqs.length > 0 && (
                <>
                  <h3>Frequently Asked Questions</h3>
                  <div className="cl-faqs">
                    {seoFaqs.map((faq) => (
                      <details key={faq.question}>
                        <summary>{faq.question}</summary>
                        <p>{faq.answer}</p>
                      </details>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        </>
      )}
    </ShopShell>
  );
};
