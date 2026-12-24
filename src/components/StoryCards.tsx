"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { SHOWROOM_INFO } from "@/data/products";
import { useSiteContent } from "@/lib/site-content/context";
import type { SiteContent } from "@/lib/site-content/schema";

type StoryCard = SiteContent["storyCards"]["cards"][number];

// Cards are edited in Admin → Homepage sections → Story cards
export const StoryCards: React.FC = () => {
  const cards = useSiteContent().storyCards.cards;

  const renderCard = (c: StoryCard) => (
    <article className="story-card" style={{ width: "100%", height: "100%" }}>
      <h2 className="story-heading">{c.heading}</h2>
      <div className={c.showMap ? "story-img story-img--map" : "story-img"}>
        {c.showMap ? (
          <iframe
            src={SHOWROOM_INFO.mapEmbedUrl}
            title="Showroom location on Google Maps"
            className="story-map"
            width="100%"
            height="100%"
            style={{ border: 0, width: "100%", height: "100%", display: "block" }}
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
      <div className="story-grid">
        {cards.map((c, i) => (
          <div key={i}>{renderCard(c)}</div>
        ))}
      </div>
    </section>
  );
};
