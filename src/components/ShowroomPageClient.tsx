"use client";

import React, { useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { SHOWROOM_INFO, getShowroomBookingWhatsAppUrl } from "@/data/products";
import { ShopShell } from "@/components/shop/ShopShell";

const ScrollProgress = dynamic(
  () => import("@/components/ScrollProgress").then((mod) => mod.ScrollProgress),
  { ssr: false }
);

const SMOOTH_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

interface Pillar {
  id: string;
  title: string;
  desc: string;
  image: string;
}

const PILLARS: Pillar[] = [
  {
    id: "precision",
    title: "PRECISION",
    desc: "Millimeter-accurate mortise joinery, hand-planed teak grains, and tailored luxury upholstery.",
    image: "/images/mf-fluted-luxury-lounge.jpg",
  },
  {
    id: "longevity",
    title: "LONGEVITY",
    desc: "Kiln-seasoned Burma and Ghanian teakwood engineered to withstand generations of real family life.",
    image: "/images/bedroom-space.jpg",
  },
  {
    id: "consistency",
    title: "CONSISTENCY",
    desc: "Certified ergonomic recliners, high-density foam rebound, and enduring seating comfort in every suite.",
    image: "/images/catalogue-recliner-featured.jpg",
  },
  {
    id: "exclusivity",
    title: "EXCLUSIVITY",
    desc: "Bespoke dimensions, imported Italian marbles, and over 500+ curated fabrics tailored to your floor plan.",
    image: "/images/dining-space.jpg",
  },
];

interface StandardItem {
  title: string;
  content: string;
}

const STANDARDS: StandardItem[] = [
  {
    title: "ONE HONEST PRICE",
    content:
      "What you see is the true price, reflecting pure craftsmanship, genuine seasoned timber, and zero artificial markups or fake promotional sales. If a price moves, it is a genuine operational or raw timber cost change.",
  },
  {
    title: "MADE TO LAST & ENDURE",
    content:
      "Every dining chair, cot, and sectional frame is engineered to withstand decades of daily family use. We test joint loads, hardware tolerances, and wood finish stability against climate, monsoon humidity, and everyday life.",
  },
  {
    title: "100% SOLID TIMBER PURITY",
    content:
      "Zero mystery particle board in our solid wood lines. We exclusively work with seasoned Burma teakwood, Ghanian teak, and engineered structural hardwoods, backed by our lifetime warranty against termites and borers.",
  },
  {
    title: "DIRECT COMMITMENT & LOCAL SUPPORT",
    content:
      "No third-party call centers or detached customer service. Our Kurnool showroom team, white-glove delivery specialists, and master carpenters personally look after your delivery, room placement, and lifelong care.",
  },
];

const MANIFESTO_WORDS: { text: string; type: "default" | "bold" | "red" }[] = [
  { text: "WE'RE", type: "default" },
  { text: "COMMITTED", type: "default" },
  { text: "TO", type: "default" },
  { text: "EVERYTHING", type: "bold" },
  { text: "WE", type: "bold" },
  { text: "MAKE,", type: "bold" },
  { text: "CHOSEN", type: "default" },
  { text: "WITH", type: "default" },
  { text: "CARE,", type: "default" },
  { text: "CHECKED", type: "default" },
  { text: "BEFORE", type: "default" },
  { text: "IT", type: "default" },
  { text: "EVER", type: "default" },
  { text: "REACHES", type: "default" },
  { text: "YOU.", type: "bold" },
  { text: "THAT'S", type: "default" },
  { text: "WHAT", type: "default" },
  { text: "WE", type: "default" },
  { text: "ACTUALLY", type: "default" },
  { text: "STAND", type: "red" },
  { text: "FOR.", type: "red" },
];

const ScrollWord: React.FC<{
  word: string;
  type: "default" | "bold" | "red";
  progress: MotionValue<number>;
  range: [number, number];
}> = ({ word, type, progress, range }) => {
  const isRed = type === "red";
  const isBold = type === "bold" || isRed;
  const activeColor = isRed ? "var(--color-burgundy)" : "var(--color-navy)";

  const color = useTransform(progress, range, ["rgba(16, 43, 70, 0.22)", activeColor]);
  const opacity = useTransform(progress, range, [0.35, 1]);

  return (
    <motion.span
      style={{
        color,
        opacity,
        fontWeight: isBold ? 800 : 700,
        display: "inline-block",
        marginRight: "0.26em",
      }}
    >
      {word}
    </motion.span>
  );
};

const ScrollManifesto: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 0.85", "end 0.35"],
  });

  const total = MANIFESTO_WORDS.length;

  return (
    <div ref={containerRef} className="cc-manifesto-wrap">
      <p className="cc-manifesto-text">
        {MANIFESTO_WORDS.map((item, idx) => {
          const start = (idx / total) * 0.82;
          const end = Math.min(1, start + 0.18);
          return (
            <ScrollWord
              key={idx}
              word={item.text}
              type={item.type}
              progress={scrollYProgress}
              range={[start, end]}
            />
          );
        })}
      </p>
    </div>
  );
};

export const ShowroomPageClient: React.FC = () => {
  const [activePillar, setActivePillar] = useState<number>(3); // "EXCLUSIVITY" expanded by default (matching reference)
  const [openStandard, setOpenStandard] = useState<number | null>(0); // First standard open by default

  const toggleStandard = (idx: number) => {
    setOpenStandard((prev) => (prev === idx ? null : idx));
  };

  return (
    <ShopShell>
      {() => (
        <main className="cc-about-page">
          <ScrollProgress />
          {/* =========================================================
              1. HERO SECTION: OUR STORY (Dual Leadership Photos + Combined Narrative)
              ========================================================= */}
          <section className="cc-hero-section">
            <div className="cc-container">
              <div className="cc-hero-wrap">
                <motion.h1
                  className="cc-page-hero-title"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, ease: SMOOTH_EASE }}
                >
                  OUR STORY
                </motion.h1>

                {/* Side-by-side Dual Leadership Photos */}
                <motion.div
                  className="cc-photos-row"
                  initial={{ opacity: 0, y: 28 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.85, delay: 0.1, ease: SMOOTH_EASE }}
                >
                  {/* Nagella Rajagopal Photo */}
                  <div>
                    <div className="cc-media-frame" style={{ aspectRatio: "4 / 5" }}>
                      <Image
                        src="/images/about-our-story.jpg"
                        alt="Nagella Rajagopal - Managing Director, Mallikarjuna Furniture World"
                        fill
                        priority
                        sizes="(max-width: 768px) 50vw, 520px"
                        style={{ objectFit: "cover", objectPosition: "top center" }}
                      />
                    </div>
                    <p className="cc-photos-caption">
                      <strong>Nagella Rajagopal</strong>
                      <span>Managing Director</span>
                    </p>
                  </div>

                  {/* Nagella Mallikarjuna Photo */}
                  <div>
                    <div className="cc-media-frame" style={{ aspectRatio: "4 / 5" }}>
                      <Image
                        src="/images/about-founder.jpg"
                        alt="Nagella Mallikarjuna - CEO, Mallikarjuna Furniture World"
                        fill
                        priority
                        sizes="(max-width: 768px) 50vw, 520px"
                        style={{ objectFit: "cover", objectPosition: "top center" }}
                      />
                    </div>
                    <p className="cc-photos-caption">
                      <strong>Nagella Mallikarjuna</strong>
                      <span>CEO</span>
                    </p>
                  </div>
                </motion.div>

                {/* Content Directly Below Both Photos */}
                <motion.div
                  className="cc-card-box cc-story-card"
                  initial={{ opacity: 0, y: 32 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.85, ease: SMOOTH_EASE }}
                >
                  <p className="cc-lead-statement">
                    <span className="cc-monogram-badge" aria-hidden="true">
                      MFW
                    </span>
                    <strong>Mallikarjuna Furniture World</strong> started with a simple idea. The things we choose to live
                    with every day should feel distinctive, deeply comfortable, and worth keeping.
                  </p>

                  <div className="cc-story-split">
                    {/* Left Column: Origins & Craft Narrative */}
                    <div>
                      <p className="cc-body-p">
                        We began with authentic solid Burma &amp; Ghanian teakwood and bespoke living suites, rejecting hollow
                        boards and fast-trend disposable releases because the home deserves furniture built to last generations.
                      </p>
                      <p className="cc-body-p">
                        From our beginnings as a master woodworking atelier to Rayalaseema&apos;s premier 15,000+ sq. ft.
                        multi-floor flagship gallery, every suite is crafted with mature seasoned timber, precision
                        mortise-and-tenon joints, and certified ergonomics.
                      </p>
                    </div>

                    {/* Right Column: Founder's Note & Core Belief */}
                    <div>
                      <h3 className="cc-quote-heading" style={{ marginTop: 0 }}>
                        &ldquo;THE FURNITURE WE CHOOSE TO LIVE WITH SHOULD FEEL CONSIDERED, USEFUL AND WORTH KEEPING.&rdquo;
                      </h3>
                      <p className="cc-body-p">
                        Built the way we intend to furnish our own homes—welcomed into over 10,000 families across Andhra Pradesh since 1998.
                      </p>
                    </div>
                  </div>

                  <hr className="cc-divider-line" />

                  <div className="cc-micro-metrics">
                    <div>
                      <div className="cc-micro-eyebrow">ALWAYS</div>
                      <div className="cc-micro-title">THOUGHTFULLY CRAFTED</div>
                    </div>
                    <div>
                      <div className="cc-micro-eyebrow">FOUNDED WITH</div>
                      <div className="cc-micro-title">SOLID TEAK TIMBER</div>
                    </div>
                    <div>
                      <div className="cc-micro-eyebrow">EXPANDED TO</div>
                      <div className="cc-micro-title">15,000+ SQ. FT. GALLERY</div>
                    </div>
                  </div>

                  <div className="cc-story-signoff">
                    <div>
                      <div className="cc-signoff-title">
                        Founding Leadership
                      </div>
                      <div className="cc-signoff-subtitle">
                        Mallikarjuna Furniture World · Kurnool
                      </div>
                    </div>
                    <a
                      href={getShowroomBookingWhatsAppUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-whatsapp cc-signoff-btn"
                    >
                      <span>Connect on WhatsApp</span>
                    </a>
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* =========================================================
              3. MARQUEE TICKER & MANIFESTO
              ========================================================= */}
          <section>
            {/* Infinite Horizontal Ticker */}
            <div className="cc-marquee-wrap" aria-hidden="true">
              <div className="cc-marquee-track">
                {[
                  "25+ YEARS OF HERITAGE",
                  "100% SOLID BURMA TEAKWOOD",
                  "LIFETIME TERMITE WARRANTY",
                  "ZERO ARTIFICIAL MARKUPS",
                  "DIRECT SHOWROOM PRICING",
                  "BESPOKE SIZING & FABRICS",
                  "COMPLIMENTARY KURNOOL DELIVERY & SETUP",
                  "15,000+ SQ. FT. GRAND GALLERY",
                  "25+ YEARS OF HERITAGE",
                  "100% SOLID BURMA TEAKWOOD",
                  "LIFETIME TERMITE WARRANTY",
                  "ZERO ARTIFICIAL MARKUPS",
                  "DIRECT SHOWROOM PRICING",
                  "BESPOKE SIZING & FABRICS",
                  "COMPLIMENTARY KURNOOL DELIVERY & SETUP",
                  "15,000+ SQ. FT. GRAND GALLERY",
                ].map((item, idx) => (
                  <span key={idx} className="cc-marquee-item">
                    <span>{item}</span>
                    <span className="cc-marquee-dot" />
                  </span>
                ))}
              </div>
            </div>

            {/* Typography Statement (Scroll-Driven Reveal Animation) */}
            <div className="cc-container">
              <ScrollManifesto />
            </div>
          </section>


          {/* =========================================================
              5. THE CORE PILLARS (Interactive Dark Showcase)
              ========================================================= */}
          <section className="cc-pillars-section">
            <div className="cc-container">
              <motion.div
                style={{ textAlign: "center" }}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.8, ease: SMOOTH_EASE }}
              >
                <h2 className="cc-pillars-heading">
                  EVERY PIECE, BUILT TO <span className="cc-pillars-underline">THE SAME STANDARD.</span>
                </h2>
              </motion.div>

              {/* 4 Interactive Accordion Cards */}
              <motion.div
                className="cc-pillars-strip"
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.85, delay: 0.1, ease: SMOOTH_EASE }}
              >
                {PILLARS.map((pillar, idx) => {
                  const isExpanded = activePillar === idx;
                  return (
                    <div
                      key={pillar.id}
                      className={`cc-pillar-card ${isExpanded ? "cc-pillar-card--expanded" : ""}`}
                      style={{ flex: isExpanded ? 3.4 : 1 }}
                      onMouseEnter={() => setActivePillar(idx)}
                      onClick={() => setActivePillar(idx)}
                      role="button"
                      tabIndex={0}
                      aria-expanded={isExpanded}
                      aria-label={`${pillar.title} pillar`}
                    >
                      <Image
                        src={pillar.image}
                        alt={pillar.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 35vw"
                        style={{
                          objectFit: "cover",
                          filter: isExpanded ? "brightness(0.92)" : "brightness(0.55)",
                        }}
                      />
                      <div className="cc-pillar-overlay" style={{ opacity: isExpanded ? 0.75 : 0.9 }} />

                      {!isExpanded && (
                        <div className="cc-pillar-collapsed-label" aria-hidden="true">
                          {pillar.title}
                        </div>
                      )}

                      {isExpanded && (
                        <div className="cc-pillar-expanded-content">
                          <h3 className="cc-pillar-expanded-title">{pillar.title}</h3>
                          <p className="cc-pillar-expanded-desc">{pillar.desc}</p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </motion.div>
            </div>
          </section>

          {/* =========================================================
              6. WHAT WE STAND BEHIND (Standards & Accordion FAQ)
              ========================================================= */}
          <section className="cc-standards-section">
            <div className="cc-container">
              <div className="cc-standards-grid">
                {/* Left Column: Sticky Title & Description */}
                <div className="cc-standards-sticky">
                  <h2 className="cc-header-title">WHAT WE STAND BEHIND</h2>
                  <div className="cc-standards-bar" />
                  <p className="cc-body-p" style={{ fontSize: "1rem" }}>
                    We design, inspect, and guarantee every piece that leaves our studio and showroom. These are our
                    foundational promises to everyone who supports our vision.
                  </p>
                </div>

                {/* Right Column: Clean Accordion List */}
                <div className="cc-accordion-list">
                  {STANDARDS.map((std, idx) => {
                    const isOpen = openStandard === idx;
                    return (
                      <div key={idx} className="cc-accordion-item">
                        <button
                          type="button"
                          className="cc-accordion-btn"
                          onClick={() => toggleStandard(idx)}
                          aria-expanded={isOpen}
                        >
                          <h3 className="cc-accordion-title">{std.title}</h3>
                          <span className="cc-accordion-icon" aria-hidden="true">
                            {isOpen ? "−" : "+"}
                          </span>
                        </button>
                        {isOpen && <p className="cc-accordion-body">{std.content}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* =========================================================
              7. VISIT OUR KURNOOL SHOWROOM (Location & Booking CTA)
              ========================================================= */}
          <section style={{ paddingBottom: "clamp(4.5rem, 7vw, 6.5rem)" }}>
            <div className="cc-container">
              <motion.div
                className="cc-visit-card"
                initial={{ opacity: 0, y: 32 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.85, ease: SMOOTH_EASE }}
              >
                <div>
                  <h2
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "clamp(2rem, 3.5vw, 2.85rem)",
                      fontWeight: 500,
                      color: "var(--color-navy)",
                      textTransform: "uppercase",
                      lineHeight: 1.15,
                      marginBottom: "1.25rem",
                    }}
                  >
                    EXPERIENCE THE COLLECTION IN PERSON
                  </h2>
                  <p className="cc-body-p" style={{ marginBottom: "1.5rem" }}>
                    Touch seasoned Burma teakwood, test motorized ergonomic recliners, compare cushion densities, and
                    consult with our bespoke interior specialists.
                  </p>

                  <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "2rem" }}>
                    <div style={{ fontSize: "0.9rem", color: "var(--color-navy)", fontWeight: 600 }}>
                      📍 {SHOWROOM_INFO.address}
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "var(--color-text-secondary)" }}>
                      🕒 {SHOWROOM_INFO.timing}
                    </div>
                    <div style={{ fontSize: "0.85rem", color: "var(--color-navy)", fontWeight: 700 }}>
                      📞 {SHOWROOM_INFO.displayPhone}
                    </div>
                  </div>

                  <div className="cc-visit-actions">
                    <a
                      href={getShowroomBookingWhatsAppUrl()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary"
                    >
                      <span>Book a Showroom Visit</span>
                    </a>
                    <a
                      href={SHOWROOM_INFO.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary"
                    >
                      <span>Open in Google Maps</span>
                    </a>
                  </div>
                </div>

                <div className="cc-media-frame" style={{ aspectRatio: "4 / 3", height: "100%", minHeight: "280px" }}>
                  <Image
                    src="/images/mf-showroom-grand-hall.jpg"
                    alt="Mallikarjuna Furniture World Grand Showroom Kurnool"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    style={{ objectFit: "cover" }}
                  />
                </div>
              </motion.div>
            </div>
          </section>
        </main>
      )}
    </ShopShell>
  );
};
