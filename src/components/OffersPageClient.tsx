"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { SHOWROOM_INFO, formatPriceINR, getWhatsAppEnquiryUrl } from "@/data/products";
import { ShopShell } from "@/components/shop/ShopShell";
import type { SiteContent } from "@/lib/site-content/schema";

type OffersPageData = SiteContent["offersPage"];

// Uses the shared site shell, so the header shortlist / inquiry list work here too
export const OffersPageClient: React.FC<{ data: OffersPageData }> = ({ data }) => (
  <ShopShell>
    {() => (
      <div className="offers-page">
        {/* Main Offers Section: Category Deal Cards + Current Promotions */}
        <section id="offers" className="offers-band offers-band--canvas offers-main">
          <div className="container">
            <div className="offers-section-head">
              <div className="offers-head-eyebrow">
                <span className="offers-head-rule" aria-hidden="true" />
                <span>{data.eyebrow}</span>
                <span className="offers-head-rule" aria-hidden="true" />
              </div>
              <h2 className="offers-section-title">
                {data.heading} <span className="offers-title-accent">{data.headingAccent}</span>
              </h2>
              <p className="offers-section-sub">{data.subtitle}</p>
            </div>

            {/* 4-Column Category / Product Offers Grid */}
            {data.showCategoryDeals !== false && data.categoryDeals.length > 0 && (
              <div className="offers-cat-grid">
                {data.categoryDeals.map((deal, idx) => {
                  const rawHref = (deal.href || "/new-arrivals").trim();
                  const isExternal = /^https?:\/\//i.test(rawHref);
                  const href = isExternal ? rawHref : rawHref.startsWith("/") ? rawHref : `/${rawHref}`;
                  const cardInner = (
                    <>
                      <div className="offers-cat-img">
                        <Image
                          src={deal.image}
                          alt={deal.title}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          style={{ objectFit: "cover" }}
                        />
                      </div>
                      <div className="offers-cat-body">
                        <h3>{deal.title}</h3>
                        <p>{deal.subtitle}</p>
                        <span className="offers-cat-link">
                          Shop Now <span aria-hidden="true">→</span>
                        </span>
                      </div>
                    </>
                  );

                  return isExternal ? (
                    <a
                      key={`${deal.title}-${idx}`}
                      href={href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="offers-cat-card"
                    >
                      {cardInner}
                    </a>
                  ) : (
                    <Link key={`${deal.title}-${idx}`} href={href} className="offers-cat-card">
                      {cardInner}
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Current Promotions Cards (editable from Admin → Offers & sales) */}
            {data.showPromotions !== false && data.promotions.length > 0 && (
              <div className="promotions-grid" style={{ marginTop: "2.75rem" }}>
                {data.promotions.map((promo, idx) => (
                  <motion.div
                    key={`${promo.title}-${idx}`}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: idx * 0.12, duration: 0.45 }}
                    className="promo-card"
                  >
                    <div
                      style={{
                        display: "inline-block",
                        alignSelf: "flex-start",
                        background: "var(--color-burgundy)",
                        color: "#FFFFFF",
                        fontSize: "0.625rem",
                        letterSpacing: "0.16em",
                        textTransform: "uppercase",
                        fontWeight: 700,
                        padding: "0.35rem 0.85rem",
                        borderRadius: "999px",
                        marginBottom: "1.25rem",
                      }}
                    >
                      {promo.badge}
                    </div>

                    <h3
                      style={{
                        fontFamily: "var(--font-serif)",
                        fontSize: "1.65rem",
                        color: "var(--color-navy)",
                        lineHeight: 1.25,
                        marginBottom: "0.75rem",
                      }}
                    >
                      {promo.title}
                    </h3>

                    <p
                      style={{
                        fontSize: "0.875rem",
                        color: "var(--color-text-secondary)",
                        lineHeight: 1.65,
                        marginBottom: "1.5rem",
                        fontWeight: 300,
                        minHeight: "4.5rem",
                      }}
                    >
                      {promo.description}
                    </p>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: "1rem",
                        marginBottom: "1.5rem",
                        padding: "1rem 1.25rem",
                        background: "var(--color-canvas, #FAF8F4)",
                        borderRadius: "8px",
                        border: "1px solid rgba(16, 43, 70, 0.08)",
                      }}
                    >
                      <div suppressHydrationWarning style={{ fontSize: "1.5rem", fontWeight: 700, color: "var(--color-burgundy)" }}>
                        {formatPriceINR(promo.offerPriceINR)}
                      </div>
                      <div suppressHydrationWarning style={{ fontSize: "0.875rem", textDecoration: "line-through", color: "var(--color-text-muted)" }}>
                        {formatPriceINR(promo.originalPriceINR)}
                      </div>
                      <div style={{ fontSize: "0.75rem", fontWeight: 700, color: "var(--color-whatsapp)", marginLeft: "auto" }}>
                        {promo.savingsText}
                      </div>
                    </div>

                    <ul
                      style={{
                        listStyle: "none",
                        padding: 0,
                        margin: "0 0 2rem 0",
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.5rem",
                        flexGrow: 1,
                      }}
                    >
                      {promo.highlights.map((h, i) => (
                        <li key={i} style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.8125rem", color: "var(--color-text-main)" }}>
                          <span style={{ color: "var(--color-burgundy)", fontWeight: 700 }}>✓</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>

                    <a
                      href={getWhatsAppEnquiryUrl(`Festive Promotion Enquiry: ${promo.title}`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp"
                      style={{
                        width: "100%",
                        justifyContent: "center",
                        padding: "0.85rem",
                        fontSize: "0.8125rem",
                        borderRadius: "999px",
                        marginTop: "auto",
                      }}
                    >
                      Claim Offer on WhatsApp
                    </a>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Custom Offer Sections added by Admin */}
        {(data.extraSections ?? []).map((sec, idx) => (
          <section key={`${sec.title}-${idx}`} className="offers-band offers-band--canvas">
            <div className="container">
              <div className="offers-feature-strip offers-feature-strip--bottom">
                {sec.image && (
                  <div className="offers-feature-bg">
                    <Image
                      src={sec.image}
                      alt={sec.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 1200px"
                      style={{ objectFit: "cover", objectPosition: "center" }}
                    />
                    <div className="offers-feature-overlay" />
                  </div>
                )}

                <div className="offers-feature-content">
                  <div className="offers-feature-left" style={{ maxWidth: "460px" }}>
                    {sec.badge && <span className="offers-feature-tag">{sec.badge}</span>}
                    <h2 className="offers-bottom-title">{sec.title}</h2>
                    {sec.description && <p className="offers-bottom-sub">{sec.description}</p>}
                  </div>

                  <div className="offers-feature-divider" aria-hidden="true" />

                  <div className="offers-feature-actions">
                    {sec.buttonHref ? (
                      <Link href={sec.buttonHref} className="offers-cta-btn">
                        <span>{sec.buttonText || "Explore Offer"}</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    ) : (
                      <a
                        href={getWhatsAppEnquiryUrl(`Offer Enquiry: ${sec.title}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-whatsapp"
                        style={{ padding: "0.85rem 1.6rem", borderRadius: "999px", fontSize: "0.8125rem" }}
                      >
                        {sec.buttonText || "Enquire on WhatsApp"}
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>
        ))}

        {/* Bottom Consultation Navy Strip */}
        {data.showCtaBanner !== false && (
        <section className="offers-band offers-band--canvas">
          <div className="container">
            <div className="offers-feature-strip offers-feature-strip--bottom">
              <div className="offers-feature-bg">
                <Image
                  src={data.ctaImage}
                  alt={data.ctaHeading}
                  fill
                  sizes="(max-width: 768px) 100vw, 1200px"
                  style={{ objectFit: "cover", objectPosition: "center" }}
                />
                <div className="offers-feature-overlay" />
              </div>

              <div className="offers-feature-content">
                <div className="offers-feature-left" style={{ maxWidth: "420px" }}>
                  <span className="offers-feature-tag">{data.ctaEyebrow}</span>
                  <h2 className="offers-bottom-title">
                    {data.ctaHeading} <span>{data.ctaHeadingAccent}</span>
                  </h2>
                  <p className="offers-bottom-sub">{data.ctaDescription}</p>
                </div>

                <div className="offers-feature-divider" aria-hidden="true" />

                <div className="offers-feature-actions">
                  <a
                    href={getWhatsAppEnquiryUrl("General Website Guidance & Pricing")}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-whatsapp"
                    style={{ padding: "0.85rem 1.6rem", borderRadius: "999px", fontSize: "0.8125rem" }}
                  >
                    Send Inquiry
                  </a>
                  <a href={`tel:${SHOWROOM_INFO.phone}`} className="offers-call-btn">
                    CALL {SHOWROOM_INFO.displayPhone}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
        )}
      </div>
    )}
  </ShopShell>
);
