"use client";

import React, { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CurrencyCode, Product } from "@/types";
import { CATEGORIES_LIST, REVIEWS, formatPriceINR, formatPriceWithCurrency, getProductUrl, getWhatsAppEnquiryUrl } from "@/data/products";
import { ShopShell } from "@/components/shop/ShopShell";
import { useCatalog } from "@/lib/catalog/context";
import { TRUST_BADGES } from "@/components/DealBanner";
import { SAMPLE_REVIEWS } from "@/data/sampleReviews";
import { ProductRow, emiPerMonth } from "@/components/shop/ProductTile";
import { PriceDiscount } from "@/components/PriceDiscount";

const CATEGORY_PAGES: Record<string, { label: string; href: string }> = {
  sofas: { label: "Sofas", href: "/sofas-kurnool" },
  recliners: { label: "Recliners", href: "/recliners-kurnool" },
  beds: { label: "Beds & Cots", href: "/beds-cots-kurnool" },
  dining: { label: "Dining", href: "/dining-tables-kurnool" },
  curtains: { label: "Curtains & Blinds", href: "/curtains-blinds-kurnool" },
};

// Close-up focus points for feature thumbnails when no dedicated feature photo exists
const FEATURE_FOCUS = ["35% 30%", "30% 75%", "68% 35%", "65% 78%"];

// Best-matching images from public/new images for the Similar Products row
const SIMILAR_PRODUCT_IMAGES: Record<string, string> = {
  "contemporary-comfort-sofa": "/new images/sofas1.jpeg",
  "aurelia-wave-sofa": "/new images/sofas6.jpeg",
  "penthouse-modular-sectional": "/new images/sofas2.jpeg",
  "royal-navy-tufted-suite": "/new images/sofas3.jpeg",
  "elysian-grand-living-suite": "/new images/sofas5.jpeg",
  "eave-modular-sofa": "/new images/sofas4.jpeg",
  "cloudcomfort-motorized-recliner": "/new images/Recliners.jpeg",
  "heritage-teakwood-king-cot": "/new images/WhatsApp Image 2026-11-25 at 16.58.36.jpeg",
  "serenity-tufted-king-bed": "/new images/WhatsApp Image 2026-11-25 at 16.58.34.jpeg",
  "italian-marble-dining-table": "/new images/WhatsApp Image 2026-11-25 at 16.58.53 (1).jpeg",
  "plinth-natural-stone-table": "/new images/WhatsApp Image 2026-11-25 at 16.58.53.jpeg",
};

const SIMILAR_CATEGORY_IMAGES: Partial<Record<Product["category"], string>> = {
  sofas: "/new images/sofas7.jpeg",
  recliners: "/new images/Recliners.jpeg",
  beds: "/new images/WhatsApp Image 2026-11-25 at 16.58.36.jpeg",
  dining: "/new images/WhatsApp Image 2026-11-25 at 16.58.53.jpeg",
  furniture: "/new images/WhatsApp Image 2026-11-25 at 16.58.32.jpeg",
};

// Deterministic hash + shuffle so each product gets a different, varied set of recommendations
// without causing SSR/client hydration mismatches.
function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = hashString(seedStr);
  for (let i = arr.length - 1; i > 0; i--) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const TABS = ["Description", "Product Features", "More Information", "Ratings & Reviews"] as const;
type Tab = (typeof TABS)[number];

const Stars: React.FC<{ value: number }> = ({ value }) => (
  <span className="pd-stars" aria-label={`${value} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i <= Math.round(value) ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5">
        <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />
      </svg>
    ))}
  </span>
);

export const ProductDetail: React.FC<{ product: Product; extraImages?: string[]; featureImages?: string[] }> = ({
  product,
  extraImages = [],
  featureImages = [],
}) => (
  <ShopShell>
    {(shop) => <ProductDetailBody key={product.id} product={product} extraImages={extraImages} featureImages={featureImages} {...shop} />}
  </ShopShell>
);

const ProductDetailBody: React.FC<{
  product: Product;
  extraImages: string[];
  featureImages: string[];
  currency: CurrencyCode;
  wishlistIds: string[];
  toggleWishlist: (p: Product) => void;
  addToEnquiry: (p: Product, f: Product["finishes"][number], qty?: number) => void;
}> = ({ product, extraImages, featureImages, currency, wishlistIds, toggleWishlist, addToEnquiry }) => {
  const { products: PRODUCTS, categories: CATALOG_CATEGORIES } = useCatalog();
  const gallery = useMemo(
    () =>
      Array.from(
        new Set(
          [product.primaryImage, product.hoverImage, ...(product.galleryImages ?? []), ...extraImages].filter(
            (src): src is string => !!src
          )
        )
      ),
    [product, extraImages]
  );

  const [imageIndex, setImageIndex] = useState(0);
  const dragStartX = React.useRef<number | null>(null);
  const [finish, setFinish] = useState(product.finishes[0]);
  const [config, setConfig] = useState(product.configurations?.[0]);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<Tab>("Description");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, [product.id]);

  const primaryCatSlug = product.categories?.find((s) => CATALOG_CATEGORIES.some((c) => c.slug === s));
  const exactCategory = primaryCatSlug ? CATALOG_CATEGORIES.find((c) => c.slug === primaryCatSlug) : undefined;
  const fallbackCategory = CATEGORY_PAGES[product.category];
  const category = exactCategory ? { label: exactCategory.label, href: exactCategory.href } : fallbackCategory;
  const categoryLabel =
    exactCategory?.label ??
    CATEGORIES_LIST.find((c) => c.id === product.category)?.title ??
    fallbackCategory?.label;
  const price = formatPriceWithCurrency(product.priceUSD, currency, product.priceINR);
  const isWishlisted = wishlistIds.includes(product.id);
  const reviews = [
    ...REVIEWS.filter((r) => r.productName.toLowerCase().includes(product.name.split(" ")[0].toLowerCase())),
    // Placeholder reviews — see src/data/sampleReviews.ts
    ...(SAMPLE_REVIEWS[product.id] ?? []),
  ];

  // Match the product's exact shop category first (e.g. Beds & Cots ≠ Wardrobes ≠ Mattresses),
  // falling back to shared secondary categories, then coarse product.category only if uncategorized.
  const related = useMemo(() => {
    const others = PRODUCTS.filter((p) => p.id !== product.id);
    if (primaryCatSlug) {
      const exactPrimary = others.filter((p) => p.categories?.includes(primaryCatSlug));
      const sharedOther = others.filter(
        (p) =>
          !p.categories?.includes(primaryCatSlug) &&
          (product.categories ?? []).some((s) => p.categories?.includes(s)),
      );
      const matched = [...exactPrimary, ...sharedOther];
      if (matched.length > 0) return matched;
    } else if ((product.categories ?? []).length > 0) {
      const shared = others.filter((p) => (product.categories ?? []).some((s) => p.categories?.includes(s)));
      if (shared.length > 0) return shared;
    }
    return others.filter((p) => p.category === product.category);
  }, [PRODUCTS, product.id, product.category, product.categories, primaryCatSlug]);
  const moreToExplore = useMemo(() => {
    const base = related.length > 0 ? related : PRODUCTS.filter((p) => p.id !== product.id && p.featured);
    return base.map((p) => {
      if (p.primaryImage) return p;
      const similarImage = SIMILAR_PRODUCT_IMAGES[p.id] ?? SIMILAR_CATEGORY_IMAGES[p.category];
      if (!similarImage) return p;
      return {
        ...p,
        primaryImage: similarImage,
        hoverImage: undefined,
        finishes: p.finishes.map((f, idx) => (idx === 0 ? { ...f, image: undefined } : f)),
      };
    });
  }, [PRODUCTS, product.id, related]);

  // Cross-category & cross-collection recommendations: varied per product, prioritized by
  // real photography, stock, and rating, with max 1 item per category on the first pass.
  const recommended = useMemo(() => {
    const excluded = new Set([product.id, ...moreToExplore.map((p) => p.id)]);
    const currentCats = new Set([product.category, ...(product.categories ?? [])]);

    const pool = PRODUCTS.filter((p) => !excluded.has(p.id) && Boolean(p.primaryImage) && p.inStock);
    const shuffled = seededShuffle(pool, `rec:${product.id}`);

    // Prefer well-rated / featured pieces while preserving per-product variety
    const otherCatFirst = [
      ...shuffled.filter((p) => !currentCats.has(p.category) && (p.featured || p.rating >= 4.7)),
      ...shuffled.filter((p) => !currentCats.has(p.category) && !(p.featured || p.rating >= 4.7)),
      ...shuffled.filter((p) => currentCats.has(p.category)),
    ];

    const TARGET = 8;
    const picked: Product[] = [];
    const seenPrimaryCat = new Set<string>();
    const pickedIds = new Set<string>();

    // Pass 1: one product per unique category for true variety
    for (const p of otherCatFirst) {
      if (picked.length >= TARGET) break;
      const key = p.categories?.[0] ?? p.category;
      if (seenPrimaryCat.has(key)) continue;
      seenPrimaryCat.add(key);
      picked.push(p);
      pickedIds.add(p.id);
    }

    // Pass 2: fill remaining slots if needed
    for (const p of otherCatFirst) {
      if (picked.length >= TARGET) break;
      if (pickedIds.has(p.id)) continue;
      picked.push(p);
      pickedIds.add(p.id);
    }

    return picked;
  }, [PRODUCTS, product.id, product.category, product.categories, moreToExplore]);

  const whatsappUrl = getWhatsAppEnquiryUrl(
    `${product.name} × ${qty}`,
    config,
    finish.name,
    product.priceOnEnquiry ? undefined : price,
    getProductUrl(product.id),
  );

  // Clean product URL (no hash / query) for sharing
  const shareUrl = () => `${window.location.origin}/product/${product.id}`;
  const shareText = `${product.name} at Mallikarjuna Furniture World, Kurnool`;

  // Phones get the native share sheet (WhatsApp, Instagram, Messages...); desktops fall back to copying the link
  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: product.name, text: shareText, url: shareUrl() });
      } catch {
        // User closed the share sheet
      }
    } else {
      copyLink();
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; nothing else to do
    }
  };

  const specs: [string, string | undefined][] = [
    ["Dimensions", product.dimensions],
    ["Materials", product.materials],
    ["Configurations", product.configurations?.join(", ")],
    ["Colours", (product.colors?.map((c) => c.name) ?? product.finishes.map((f) => f.name)).join(", ")],
    ["Warranty", product.warranty],
    ["Availability", product.availability],
    ["Collection", product.designer],
  ];


  return (
    <>
      <nav aria-label="Breadcrumb" className="shop-crumbs">
        <Link href="/">Home</Link>
        <span aria-hidden="true">/</span>
        {category && (
          <>
            <Link href={category.href}>{categoryLabel}</Link>
            <span aria-hidden="true">/</span>
          </>
        )}
        <span>{product.name}</span>
      </nav>

      {/* Gallery + buy box */}
      <section className="pd-top">
        <div className="pd-gallery">
          {/* Thumbnails + main photo; the thumbnail rail sticks within this block only */}
          <div className="pd-media">
            {gallery.length > 1 && (
              <div className="pd-thumbs">
                {gallery.map((src, i) => (
                  <button
                    key={src}
                    type="button"
                    className={i === imageIndex ? "is-active" : undefined}
                    onClick={() => setImageIndex(i)}
                    aria-label={`Show image ${i + 1}`}
                  >
                    <Image src={src} alt="" fill sizes="80px" style={{ objectFit: "cover" }} />
                  </button>
                ))}
              </div>
            )}
            <div
              className="pd-main"
              style={gallery.length > 1 ? { cursor: "grab", touchAction: "pan-y", userSelect: "none" } : undefined}
              onPointerDown={(e) => {
                if (gallery.length > 1) dragStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (dragStartX.current === null || gallery.length <= 1) return;
                const dx = e.clientX - dragStartX.current;
                dragStartX.current = null;
                if (dx <= -35) setImageIndex((i) => (i + 1) % gallery.length);
                else if (dx >= 35) setImageIndex((i) => (i - 1 + gallery.length) % gallery.length);
              }}
            >
              <Image src={gallery[imageIndex]} alt={product.name} fill priority draggable={false} sizes="(max-width: 1060px) 100vw, 55vw" style={{ objectFit: "cover" }} />
              <button
                type="button"
                className={`pt-heart${isWishlisted ? " is-on" : ""}`}
                onClick={() => toggleWishlist(product)}
                aria-label={isWishlisted ? "Remove from shortlist" : "Save to shortlist"}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill={isWishlisted ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
              <button type="button" className="pt-heart pd-share-fab" onClick={nativeShare} aria-label="Share this product" title={copied ? "Link copied" : "Share"}>
                {copied ? (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M20 6 9 17l-5-5" />
                  </svg>
                ) : (
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="18" cy="5" r="3" />
                    <circle cx="6" cy="12" r="3" />
                    <circle cx="18" cy="19" r="3" />
                    <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          <ul className="pd-trust">
            {TRUST_BADGES.map((t) => (
              <li key={t.label}>
                <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  {t.icon}
                </svg>
                <span className="deal-trust-full">{t.label}</span>
                <span className="deal-trust-short">{t.short}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pd-info">
          <h1>{product.name}</h1>
          <div className="pd-rating">
            <Stars value={product.rating} />
            <span>
              {product.rating.toFixed(1)} · {product.reviewCount} reviews
            </span>
          </div>

          <div className="pd-price" suppressHydrationWarning>
            {product.priceOnEnquiry && <small>Starting from</small>}
            <strong>{price}</strong>
            <PriceDiscount product={product} currency={currency} variant="detail" />
            <span>Inclusive of all taxes</span>
          </div>
          {currency === "INR" && (
            <p className="pd-emi">
              No Cost EMI from <b>{formatPriceINR(emiPerMonth(product))}/month</b> for 6 months
            </p>
          )}

          <div className="pd-offers">
            <p>
              <b>Use code CASA500</b> for ₹500 off on orders of ₹25,000 and above
            </p>
            <p>
              <b>2% Cashback</b> on UPI payments
            </p>
          </div>

          {/* Color / Finish selector temporarily hidden
          <div className="pd-option">
            <span className="pd-label">
              Finish: <b>{finish.name}</b>
            </span>
            <div className="pd-swatches">
              {product.finishes.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={f.id === finish.id ? "is-active" : undefined}
                  style={{ backgroundColor: f.colorHex }}
                  onClick={() => {
                    setFinish(f);
                    if (f.image) setImageIndex(Math.max(0, gallery.indexOf(f.image)));
                  }}
                  aria-label={f.name}
                  title={f.name}
                />
              ))}
            </div>
          </div>
          */}

          {product.configurations && product.configurations.length > 0 && (
            <div className="pd-option">
              <span className="pd-label">Size / Configuration</span>
              <div className="pd-chips">
                {product.configurations.map((c) => (
                  <button key={c} type="button" className={c === config ? "is-active" : undefined} onClick={() => setConfig(c)}>
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="pd-actions">
            <div className="pd-qty" aria-label="Quantity">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">
                −
              </button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="Increase quantity">
                +
              </button>
            </div>
            <button type="button" className="pd-btn pd-btn--outline" onClick={() => addToEnquiry(product, finish, qty)}>
              Add to Inquiry List
            </button>
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="pd-btn pd-btn--solid">
              Send Inquiry
            </a>
          </div>

          {(product.description || product.details.length > 0 || specs.some(([k, v]) => ["Dimensions", "Materials", "Warranty", "Availability"].includes(k) && v)) && (
            <div className="pd-quick-summary">
              {product.description && <p className="pd-quick-desc">{product.description}</p>}

              {product.details.length > 0 && (
                <ul className="pd-quick-highlights">
                  {product.details.slice(0, 3).map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}

              {specs.some(([k, v]) => ["Dimensions", "Materials", "Warranty", "Availability"].includes(k) && v) && (
                <dl className="pd-quick-specs">
                  {specs
                    .filter(([k, v]) => ["Dimensions", "Materials", "Warranty", "Availability"].includes(k) && v)
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                </dl>
              )}

              <button
                type="button"
                className="pd-quick-more"
                onClick={() => {
                  setTab("Description");
                  document.getElementById("pd-details")?.scrollIntoView({ behavior: "smooth", block: "start" });
                }}
              >
                View full details <span aria-hidden="true">↓</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Tabs */}
      <section id="pd-details" className="pd-tabs shop-pad">
        <div className="pd-tabs-card">
        <div className="pd-tablist" role="tablist">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "is-active" : undefined} onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </div>
        {/* All panels share one grid cell, so the card keeps the tallest panel's height and the page never jumps */}
        <div className="pd-panels">
          {TABS.map((t) => (
            <div key={t} className={`pd-panel${tab === t ? " is-active" : ""}`} role="tabpanel" aria-hidden={tab !== t} inert={tab !== t}>
              {t === "Description" && (
                <>
                  <p>{product.description}</p>
                  {product.expandableSections?.map((s) => (
                    <div key={s.title}>
                      <h3>{s.title}</h3>
                      <p>{s.content}</p>
                    </div>
                  ))}
                </>
              )}
              {t === "Product Features" && (
                <ul className="pd-features">
                  {product.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              )}
              {t === "More Information" && (
                <dl className="pd-specs">
                  {specs
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                </dl>
              )}
              {t === "Ratings & Reviews" && (
                <div className="pd-reviews">
                  <div className="pd-review-score">
                    <strong>{product.rating.toFixed(1)}</strong>
                    <Stars value={product.rating} />
                    <span>{product.reviewCount} verified reviews</span>
                  </div>
                  {reviews.length > 0 ? (
                    reviews.map((r) => (
                      <article key={r.id} className="pd-review-card">
                        <strong>{r.author}</strong>
                        <div className="pd-review-meta">
                          <span>Quality</span>
                          <Stars value={r.rating} />
                          <time>{r.date}</time>
                        </div>
                        <p>{r.comment}</p>
                      </article>
                    ))
                  ) : (
                    <article className="pd-review-card">
                      <p>No written reviews for this piece yet. Bought it from us? Share your experience on WhatsApp.</p>
                    </article>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        </div>
        <p className="pd-disclaimer">
          <b>Disclaimer:</b> The actual product may look slightly different from the images due to natural variations in wood grain,
          fabric, colour and texture, as well as lighting during photography. Each piece is unique, and these variations are normal.
        </p>
      </section>

      {/* Feature callouts around the product */}
      <section className="pd-callouts shop-pad">
        <h2 className="shop-h2">Key Features</h2>
        <div className="pd-callouts-grid">
          {[product.details.slice(0, 2), product.details.slice(2, 4)].map((side, s) => (
            <ul key={s} className={`pd-callouts-list pd-callouts-list--${s === 0 ? "left" : "right"}`}>
              {side.map((d, j) => {
                const i = s * 2 + j;
                return (
                  <li key={d}>
                    <span className="pd-feature-img">
                      {featureImages[i] ? (
                        <Image src={featureImages[i]} alt="" fill sizes="120px" style={{ objectFit: "cover" }} />
                      ) : (
                        // No dedicated photo yet: show a close-up of the product photo
                        <span className="pd-feature-zoom" style={{ backgroundImage: `url("${product.primaryImage}")`, backgroundPosition: FEATURE_FOCUS[i] }} />
                      )}
                    </span>
                    <p>{d}</p>
                  </li>
                );
              })}
            </ul>
          ))}
          <div className="pd-callouts-img">
            <Image src={product.primaryImage} alt={`${product.name} details`} fill draggable={false} sizes="(max-width: 1060px) 100vw, 40vw" style={{ objectFit: "cover" }} />
          </div>
        </div>
      </section>

      <ProductRow
        title={related.length > 0 ? `More ${categoryLabel ?? "Similar Designs"}` : "You May Also Like"}
        products={moreToExplore}
        currency={currency}
        wishlistIds={wishlistIds}
        onToggleWishlist={toggleWishlist}
        onAddToCart={(prod, f) => addToEnquiry(prod, f)}
      />

      {recommended.length > 0 && (
        <ProductRow
          title="Recommended for You"
          products={recommended}
          currency={currency}
          wishlistIds={wishlistIds}
          onToggleWishlist={toggleWishlist}
          onAddToCart={(prod, f) => addToEnquiry(prod, f)}
        />
      )}
    </>
  );
};
