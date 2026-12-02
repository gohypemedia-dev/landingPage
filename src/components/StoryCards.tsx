"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { SHOWROOM_INFO } from "@/data/products";
import { useSiteContent } from "@/lib/site-content/context";
import type { SiteContent } from "@/lib/site-content/schema";

type StoryCard = SiteContent["storyCards"]["cards"][number];

// Cards are edited in Admin → Homepage sections → Story cards
export const StoryCards: React.FC = () => {
  const cards = useSiteContent().storyCards.cards;
  const [index, setIndex] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const update = () => setIsMobile(window.innerWidth <= 640);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  const maxIndex = cards.length - 1;
  const clamped = Math.min(index, maxIndex);

  const swipeStart = useRef<number | null>(null);
  const onSwipeStart = (e: React.PointerEvent) => {
    swipeStart.current = e.clientX;
  };
  const onSwipeEnd = (e: React.PointerEvent) => {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) < 35) return;
    if (dx < 0) {
      setIndex((prev) => Math.min(maxIndex, prev + 1));
    } else {
      setIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const renderCard = (c: StoryCard) => (
    <article className="story-card" style={{ width: "100%", height: "100%" }}>
      <h2 className="story-heading">{c.heading}</h2>
      <div className="story-img">
        {c.showMap ? (
          <iframe
            src={SHOWROOM_INFO.mapEmbedUrl}
            title="Showroom location on Google Maps"
            className="story-map"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        ) : (
          <Image
            src={c.href === "/furniture-showroom-kurnool" || c.heading === "About" ? "/images/ceo-mallikarjuna.jpg" : c.image.src}
            alt={c.image.alt}
            fill
            sizes="(max-width: 900px) 100vw, 33vw"
            style={{ objectFit: "cover", objectPosition: "top center" }}
          />
        )}
      </div>
      <h3 className="story-title">{c.title}</h3>
      <p className="story-text">{c.text}</p>
      {c.external ? (
        <a href={c.href} target="_blank" rel="noopener noreferrer" className="story-link">
          {c.cta} <span aria-hidden="true">→</span>
        </a>
      ) : (
        <Link href={c.href} className="story-link">
          {c.cta} <span aria-hidden="true">→</span>
        </Link>
      )}
    </article>
  );

  if (cards.length === 0) return null;

  return (
    <section className="story" aria-label="About Mallikarjuna Furniture World">
      {mounted && isMobile ? (
        <div style={{ position: "relative", width: "100%", overflow: "hidden" }}>
          {/* Sliding track */}
          <div
            style={{ overflow: "hidden", touchAction: "pan-y", width: "100%" }}
            onPointerDown={onSwipeStart}
            onPointerUp={onSwipeEnd}
            onPointerCancel={() => (swipeStart.current = null)}
          >
            <motion.div
              className="story-mobile-track"
              initial={false}
              animate={{ x: `-${clamped * 100}%` }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              style={{
                display: "flex",
                width: "100%",
                alignItems: "flex-start",
              }}
            >
              {cards.map((c, i) => (
                <div
                  key={i}
                  style={{
                    width: "100%",
                    minWidth: "100%",
                    flexShrink: 0,
                    padding: "0 0.25rem",
                  }}
                >
                  {renderCard(c)}
                </div>
              ))}
            </motion.div>
          </div>

          {/* Mobile side arrows for sliding between About / Craftsmanship / Visit Us cards */}
          {clamped > 0 && (
            <button
              type="button"
              aria-label="Previous card"
              onClick={() => setIndex(Math.max(0, clamped - 1))}
              style={{
                position: "absolute",
                left: "0.75rem",
                top: "38%",
                transform: "translateY(-50%)",
                zIndex: 5,
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                background: "rgba(255, 255, 255, 0.92)",
                border: "1px solid rgba(16, 43, 70, 0.14)",
                boxShadow: "0 2px 10px rgba(0, 0, 0, 0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "var(--color-navy, #102B46)",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
          )}
          {clamped < cards.length - 1 && (
            <button
              type="button"
              aria-label="Next card"
              onClick={() => setIndex(Math.min(cards.length - 1, clamped + 1))}
              style={{
                position: "absolute",
                right: "0.75rem",
                top: "38%",
                transform: "translateY(-50%)",
                zIndex: 5,
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                background: "rgba(255, 255, 255, 0.92)",
                border: "1px solid rgba(16, 43, 70, 0.14)",
                boxShadow: "0 2px 10px rgba(0, 0, 0, 0.14)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "var(--color-navy, #102B46)",
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          )}

          {/* Progress bar & navigation arrows */}
          <div
            className="story-mobile-controls"
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "1.25rem 0.25rem 0",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "1rem", flex: 1, marginRight: "1rem" }}>
              <span
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.6875rem",
                  letterSpacing: "0.08em",
                  fontWeight: 600,
                  color: "#555555",
                  whiteSpace: "nowrap",
                }}
              >
                {String(clamped + 1).padStart(2, "0")} / {String(cards.length).padStart(2, "0")}
              </span>
              <div
                style={{
                  position: "relative",
                  flex: 1,
                  height: "2px",
                  background: "#E4E4E4",
                  overflow: "hidden",
                }}
              >
                <motion.div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    height: "100%",
                    background: "#111111",
                  }}
                  animate={{ width: `${((clamped + 1) / cards.length) * 100}%` }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <button
                type="button"
                onClick={() => setIndex((prev) => Math.max(0, prev - 1))}
                disabled={clamped === 0}
                aria-label="Previous story"
                className="audo-arrow"
                style={{ width: "34px", height: "34px" }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 12H5M12 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setIndex((prev) => Math.min(maxIndex, prev + 1))}
                disabled={clamped >= maxIndex}
                aria-label="Next story"
                className="audo-arrow audo-arrow--next"
                style={{ width: "34px", height: "34px" }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M5 12h14M12 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="story-grid">
          {cards.map((c, i) => (
            <div key={i}>{renderCard(c)}</div>
          ))}
        </div>
      )}
    </section>
  );
};
