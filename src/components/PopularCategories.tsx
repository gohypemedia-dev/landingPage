"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { useCatalog } from "@/lib/catalog/context";
import { useSiteContent } from "@/lib/site-content/context";

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];
const INITIAL_DESKTOP_COUNT = 12;
const INITIAL_MOBILE_COUNT = 9;

// Circles are edited in Admin → Homepage sections → Popular categories,
// falling back to live category photos from Admin → Categories when not overridden.
export const PopularCategories: React.FC = () => {
  const { popularCategories } = useSiteContent();
  const catalog = useCatalog();
  const [expanded, setExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const check = () => setIsMobile(window.innerWidth <= 1024);
    check();
    window.addEventListener("resize", check);
    return () => window.removeEventListener("resize", check);
  }, []);

  const initialCount = isMobile ? INITIAL_MOBILE_COUNT : INITIAL_DESKTOP_COUNT;
  const hasMore = popularCategories.items.length > initialCount;
  const visibleItems = expanded
    ? popularCategories.items
    : popularCategories.items.slice(0, initialCount);

  return (
    <section className="pc-section" aria-labelledby="pc-heading">
      <motion.h2
        id="pc-heading"
        className="pc-heading"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.8 }}
        transition={{ duration: 0.8, ease: EASE }}
      >
        {popularCategories.heading}
      </motion.h2>

      <ul className="pc-grid">
        {visibleItems.map((c, i) => {
          const cat = catalog.categories.find(
            (k) =>
              k.href === c.href ||
              k.slug === c.href.replace(/^\//, "").replace(/-kurnool$/, "") ||
              k.label.toLowerCase() === c.label.toLowerCase(),
          );
          const imageSrc = c.image || cat?.image || "/images/showroom-kurnool-main.jpg";
          const label = c.label || cat?.label || "";
          const href = c.href || cat?.href || "/";

          return (
            <motion.li
              key={c.href || i}
              initial={{ opacity: 0, y: 28, scale: 0.94 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.8, delay: (i % initialCount) * 0.05, ease: EASE }}
            >
              <Link href={href} className="pc-item">
                <span className="pc-circle">
                  <Image
                    src={imageSrc}
                    alt={label}
                    fill
                    sizes="(max-width: 640px) 30vw, 240px"
                    quality={90}
                    style={{ objectFit: "cover" }}
                  />
                </span>
                <span className="pc-label">{label}</span>
              </Link>
            </motion.li>
          );
        })}
      </ul>

      {hasMore && (
        <div className="pc-more-wrap">
          <button
            type="button"
            className="pc-more-btn"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
          >
            <span>{expanded ? "View Less" : "View More"}</span>
            <svg
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.25s ease",
              }}
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        </div>
      )}
    </section>
  );
};
