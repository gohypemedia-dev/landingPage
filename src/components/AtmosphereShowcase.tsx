"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useInView, useScroll, useTransform } from "framer-motion";
import { CurrencyCode, Product, ProductFinish } from "@/types";
import { formatPriceWithCurrency } from "@/data/products";
import { useCatalog } from "@/lib/catalog/context";
import { useSiteContent } from "@/lib/site-content/context";
import { PriceDiscount } from "@/components/PriceDiscount";

interface AtmosphereShowcaseProps {
  currency: CurrencyCode;
  onQuickView: (p: Product) => void;
  onAddToCart?: (p: Product, f: ProductFinish) => void;
  /** Rendered between the second and third banner (the Inspiration carousel). */
  children?: React.ReactNode;
}

interface BannerData {
  id: string;
  index: string;
  title: string;
  desc: string;
  href: string;
  linkText: string;
  image: string;
  alt: string;
  objectPosition: string;
  /** Average tone of the photo, painted behind it so nothing ever flashes white. */
  bg: string;
  /** Side the title + copy sit on; the product column takes the other side. */
  side: "left" | "right";
  products: Product[];
}

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];
const COLUMN_SPEED = 60; // px per second, drifting upward on desktop
const REEL_SPEED = 44; // px per second, drifting sideways on mobile
const COPIES = 4;

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return matches;
}

// A looping track that drifts on its own and can be dragged / flicked by hand.
// After a flick it eases back to the gentle drift, so it never stops.
const AutoDragTrack: React.FC<{
  axis: "x" | "y";
  speed: number;
  /** Pixels of clear space before the first item (keeps it below the nav bar). */
  inset?: number;
  active: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ axis, speed, inset = 0, active, className, children }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const base = reduceMotion ? 0 : speed;
  const s = useRef({ offset: 0, vel: speed, period: 0, dragging: false, last: 0, lastT: 0, moved: 0 });

  // Length of one copy of the items, so the loop can wrap invisibly.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const cs = getComputedStyle(track);
      const gap = parseFloat(axis === "y" ? cs.rowGap : cs.columnGap) || 0;
      const total = axis === "y" ? track.scrollHeight : track.scrollWidth;
      s.current.period = (total + gap) / COPIES;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    return () => ro.disconnect();
  }, [axis]);

  useEffect(() => {
    if (!active) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const st = s.current;
      const track = trackRef.current;
      if (track) {
        if (!st.dragging) {
          st.offset += st.vel * dt;
          st.vel += (base - st.vel) * Math.min(dt * 2.2, 1);
        }
        if (st.period > 0) st.offset = ((st.offset % st.period) + st.period) % st.period;
        const pos = inset - st.period - st.offset;
        track.style.transform =
          axis === "y" ? `translate3d(0, ${pos}px, 0)` : `translate3d(${pos}px, 0, 0)`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, axis, base, inset]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    const st = s.current;
    const read = (ev: { clientX: number; clientY: number }) => (axis === "y" ? ev.clientY : ev.clientX);
    st.dragging = true;
    st.moved = 0;
    st.last = read(e);
    st.lastT = performance.now();
    st.vel = 0;

    const move = (ev: PointerEvent) => {
      const pos = read(ev);
      const now = performance.now();
      const d = st.last - pos;
      st.offset += d;
      st.moved += Math.abs(d);
      const dt = Math.max((now - st.lastT) / 1000, 0.001);
      st.vel = st.vel * 0.7 + (d / dt) * 0.3;
      st.last = pos;
      st.lastT = now;
    };
    const up = () => {
      st.dragging = false;
      if (performance.now() - st.lastT > 90) st.vel = base;
      st.vel = Math.max(-3500, Math.min(3500, st.vel));
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return (
    <div
      className={className}
      onPointerDown={onPointerDown}
      // A drag must not count as a click on the card underneath.
      onClickCapture={(e) => {
        if (s.current.moved > 6) {
          e.stopPropagation();
          e.preventDefault();
        }
      }}
      style={{ touchAction: axis === "y" ? "none" : "pan-y", userSelect: "none", cursor: "grab" }}
    >
      <div ref={trackRef} className={`atm-loop is-${axis}`}>
        {Array.from({ length: COPIES }, (_, i) => (
          <React.Fragment key={i}>{children}</React.Fragment>
        ))}
      </div>
    </div>
  );
};

const BannerProductCard: React.FC<{
  product: Product;
  currency: CurrencyCode;
  onQuickView: (p: Product) => void;
}> = ({ product, currency, onQuickView }) => (
  <div className="atm-card" onClick={() => onQuickView(product)}>
    <div className="atm-card__image">
      <Image
        src={product.primaryImage}
        alt={product.name}
        fill
        sizes="400px"
        draggable={false}
        style={{ objectFit: "fill", objectPosition: "center" }}
      />
    </div>
    <div className="atm-card__meta">
      <h3 className="atm-card__name">{product.name}</h3>
      <div className="atm-card__price" suppressHydrationWarning>
        {product.priceOnEnquiry
          ? "Price on enquiry"
          : formatPriceWithCurrency(product.priceUSD, currency, product.priceINR)}
        <PriceDiscount product={product} currency={currency} />
      </div>
    </div>
  </div>
);

// Each letter of the title fades up in turn once the banner is on screen.
const SplitTitle: React.FC<{ text: string; show: boolean }> = ({ text, show }) => (
  <h2 className="atm-title" aria-label={text}>
    {Array.from(text).map((ch, i) => (
      <motion.span
        key={i}
        aria-hidden="true"
        className="atm-letter"
        initial={false}
        animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
        transition={show ? { duration: 0.85, delay: 0.1 + i * 0.075, ease: EASE } : { duration: 0.3 }}
      >
        {ch === " " ? " " : ch}
      </motion.span>
    ))}
  </h2>
);

// A banner scrolls with the page like any other section. Inside it the photo
// drifts slowly (parallax), the title reveals letter by letter, and the product
// column keeps moving by itself until you grab it.
const AtmosphereBanner: React.FC<{
  data: BannerData;
  currency: CurrencyCode;
  onQuickView: (p: Product) => void;
}> = ({ data, currency, onQuickView }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery("(max-width: 900px)");
  const inView = useInView(frameRef, { margin: "160px 0px 160px 0px" });
  const [revealed, setRevealed] = useState(false);

  // Reveal as the banner settles into view; reset only after it has left.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.6) setRevealed(true);
        else if (entry.intersectionRatio < 0.03) setRevealed(false);
      },
      { threshold: [0, 0.03, 0.6, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  const isLeft = data.side === "left";
  const cards = data.products.map((p) => (
    <BannerProductCard key={p.id} product={p} currency={currency} onQuickView={onQuickView} />
  ));

  return (
    <section ref={sectionRef} className="atm-banner" aria-label={data.title}>
      <div ref={frameRef} className="atm-frame" style={{ backgroundColor: data.bg }}>
        <motion.div className="atm-image" style={{ y: imageY }}>
          <Image
            src={data.image}
            alt={data.alt}
            fill
            loading="eager"
            fetchPriority="low"
            sizes="100vw"
            style={{ objectFit: "cover", objectPosition: data.objectPosition }}
          />
        </motion.div>
        <div className="atm-shade" aria-hidden="true" />

        <div className={`atm-title-block ${isLeft ? "is-left" : "is-right"}`}>
          <SplitTitle text={data.title} show={revealed} />
        </div>

        <motion.div
          className={`atm-copy-block ${isLeft ? "is-left" : "is-right"}`}
          initial={false}
          animate={revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
          transition={revealed ? { duration: 0.8, delay: 0.55, ease: EASE } : { duration: 0.3 }}
        >
          <p className="atm-copy">
            <span className="atm-bullet" aria-hidden="true" />
            {data.desc}
          </p>
          <Link href={data.href} className="atm-shop-btn">
            <span>{data.linkText}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
        </motion.div>

        {isMobile ? (
          <div className="atm-mobile-reel" data-cursor="drag">
            <AutoDragTrack axis="x" speed={REEL_SPEED} active={inView} className="atm-reel-viewport">
              {cards}
            </AutoDragTrack>
          </div>
        ) : (
          <div className={`atm-col-wrap ${isLeft ? "is-right" : "is-left"}`} data-cursor="drag">
            <AutoDragTrack axis="y" speed={COLUMN_SPEED} inset={96} active={inView} className="atm-col-viewport">
              {cards}
            </AutoDragTrack>
          </div>
        )}
      </div>
    </section>
  );
};

type CatalogCategory = ReturnType<typeof useCatalog>["categories"][number];

// Banner title word → room & fallback link, for saved banners that have neither a category nor a matching link.
const TITLE_ROOMS: Record<string, string> = { living: "living", bedroom: "bedroom", dining: "dining", office: "study", study: "study" };
const TITLE_HREFS: Record<string, string> = {
  living: "/living",
  bedroom: "/bedroom",
  office: "/category/study-office",
  study: "/category/study-office",
  dining: "/dining-tables-kurnool",
};

const bannerHref = (b: { href: string; title: string }): string => {
  const trimmed = b.href?.trim();
  if (trimmed) return trimmed;
  const key = b.title.toLowerCase().replace(/[^a-z]/g, "");
  return TITLE_HREFS[key] ?? "/new-arrivals";
};

/**
 * The shop categories a banner's products come from: the category set on the banner,
 * else the category its button links to, else every category in the room named by its title.
 */
const bannerCategories = (b: { category?: string; href: string; title: string }, categories: CatalogCategory[]): string[] => {
  const explicit = b.category?.trim();
  if (explicit && categories.some((c) => c.slug === explicit)) return [explicit];
  const path = b.href.split(/[?#]/)[0].replace(/\/$/, "");
  const linked = categories.find((c) => c.href === path);
  if (linked) return [linked.slug];
  const room = TITLE_ROOMS[b.title.toLowerCase().replace(/[^a-z]/g, "")];
  return room ? categories.filter((c) => c.room === room).map((c) => c.slug) : [];
};

// Products from the banner's category: the chosen ids first (only if they are in the
// category), then the rest of the category. A product whose photo is the banner photo
// itself is skipped so it never repeats on the page.
const pick = (products: Product[], slugs: string[], ids: string[], bannerImage: string, count = 6): Product[] => {
  const inCategory = slugs.length ? products.filter((p) => p.categories?.some((c) => slugs.includes(c))) : products;
  const pool = inCategory.length ? inCategory : products;
  const out: Product[] = [];
  const add = (p?: Product) => {
    if (p && out.length < count && p.primaryImage !== bannerImage && !out.some((x) => x.id === p.id)) out.push(p);
  };
  ids.forEach((id) => add(pool.find((p) => p.id === id)));
  pool.filter((p) => p.inStock).forEach((p) => add(p));
  pool.forEach((p) => add(p));
  return out;
};

export const AtmosphereShowcase: React.FC<AtmosphereShowcaseProps> = ({ currency, onQuickView, children }) => {
  // Banners are edited in Admin → Homepage sections → Room banners.
  // Sides alternate (title left, then right) so the layout keeps its rhythm.
  const wrapRef = useRef<HTMLDivElement>(null);
  const isPhone = useMediaQuery("(max-width: 640px)");
  const { atmosphere } = useSiteContent();
  const { products: allProducts, categories } = useCatalog();
  const banners: BannerData[] = atmosphere.banners.map((b, i) => ({
    id: `banner-${i}`,
    index: String(i + 1).padStart(2, "0"),
    title: b.title,
    desc: b.description,
    href: bannerHref(b),
    linkText: b.linkText,
    image:
      i === 1 && b.image.src === "/images/bedroom-space.jpg"
        ? "/images/bedroom-banner-light.jpg"
        : b.image.src,
    alt: b.image.alt,
    objectPosition:
      i === 0 && (!b.objectPosition || b.objectPosition === "center 55%")
        ? "center top"
        : b.objectPosition || "center",
    bg: b.background || "#6B5B4A",
    side: i % 2 === 0 ? "left" : "right",
    products: pick(allProducts, bannerCategories(b, categories), b.productIds, b.image.src),
  }));

  // The optional children (Inspiration carousel) sit after the second banner.
  const split = Math.min(2, banners.length);

  // Phone-only one-section-at-a-time scroll trigger for the 4 room banners (Living, Bedroom, Office, Dining).
  // No overlap, never affects the rest of the page, and leaves horizontal product reel swipes untouched.
  useEffect(() => {
    if (!isPhone) return;
    const wrap = wrapRef.current;
    if (!wrap) return;

    let animating = false;
    let lockTimer: number | null = null;
    let startY = 0;
    let startX = 0;
    let inReel = false;
    let decided: "none" | "vertical" | "horizontal" = "none";

    const getBanners = () => Array.from(wrap.querySelectorAll<HTMLElement>(".atm-banner"));
    const bannerTop = (el: HTMLElement) => el.getBoundingClientRect().top + window.scrollY;

    const currentBannerIndex = (els: HTMLElement[]) => {
      if (els.length === 0) return -1;
      const y = window.scrollY;
      const firstTop = bannerTop(els[0]);
      const lastTop = bannerTop(els[els.length - 1]);
      // Only lock inside the 4 room banners (with slight tolerance for alignment)
      if (y < firstTop - 80 || y > lastTop + 80) return -1;

      let best = 0;
      let bestDist = Infinity;
      els.forEach((el, i) => {
        const d = Math.abs(bannerTop(el) - y);
        if (d < bestDist) {
          bestDist = d;
          best = i;
        }
      });
      return best;
    };

    const scrollToBanner = (el: HTMLElement) => {
      animating = true;
      const target = bannerTop(el);
      const start = window.scrollY;
      const diff = target - start;
      const duration = 680;
      const t0 = performance.now();

      const step = (now: number) => {
        const p = Math.min((now - t0) / duration, 1);
        // Smooth ease-in-out quintic curve for a silky glide between sections
        const eased = p < 0.5 ? 16 * p * p * p * p * p : 1 - Math.pow(-2 * p + 2, 5) / 2;
        window.scrollTo({ top: start + diff * eased, behavior: "instant" });
        if (p < 1) {
          requestAnimationFrame(step);
        } else {
          if (lockTimer) window.clearTimeout(lockTimer);
          lockTimer = window.setTimeout(() => {
            animating = false;
          }, 150);
        }
      };
      requestAnimationFrame(step);
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      startX = e.touches[0].clientX;
      decided = "none";
      inReel = !!(e.target as HTMLElement | null)?.closest(".atm-mobile-reel");
    };

    const onTouchMove = (e: TouchEvent) => {
      if (animating) {
        e.preventDefault();
        return;
      }
      if (e.touches.length !== 1) return;
      const dy = startY - e.touches[0].clientY;
      const dx = startX - e.touches[0].clientX;

      if (decided === "none" && (Math.abs(dy) > 8 || Math.abs(dx) > 8)) {
        decided = Math.abs(dy) > Math.abs(dx) * 1.15 ? "vertical" : "horizontal";
      }
      if (decided !== "vertical" || inReel) return;

      const els = getBanners();
      const idx = currentBannerIndex(els);
      if (idx === -1) return;

      const goingDown = dy > 0;
      const goingUp = dy < 0;
      // At the first banner scrolling up, or last banner scrolling down: let normal page scroll continue.
      if ((idx === 0 && goingUp) || (idx === els.length - 1 && goingDown)) return;

      e.preventDefault();
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (animating || decided !== "vertical" || inReel) return;
      const touch = e.changedTouches[0];
      if (!touch) return;
      const dy = startY - touch.clientY;
      if (Math.abs(dy) < 28) return;

      const els = getBanners();
      const idx = currentBannerIndex(els);
      if (idx === -1) return;

      const nextIdx = dy > 0 ? idx + 1 : idx - 1;
      if (nextIdx < 0 || nextIdx >= els.length) return;
      scrollToBanner(els[nextIdx]);
    };

    const onWheel = (e: WheelEvent) => {
      if (animating) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (Math.abs(e.deltaY) < 12) return;
      const els = getBanners();
      const idx = currentBannerIndex(els);
      if (idx === -1) return;

      const nextIdx = e.deltaY > 0 ? idx + 1 : idx - 1;
      if (nextIdx < 0 || nextIdx >= els.length) return;
      e.preventDefault();
      e.stopPropagation();
      scrollToBanner(els[nextIdx]);
    };

    wrap.addEventListener("touchstart", onTouchStart, { passive: true });
    wrap.addEventListener("touchmove", onTouchMove, { passive: false });
    wrap.addEventListener("touchend", onTouchEnd, { passive: true });
    wrap.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      if (lockTimer) window.clearTimeout(lockTimer);
      wrap.removeEventListener("touchstart", onTouchStart);
      wrap.removeEventListener("touchmove", onTouchMove);
      wrap.removeEventListener("touchend", onTouchEnd);
      wrap.removeEventListener("wheel", onWheel);
    };
  }, [isPhone]);

  return (
    <div ref={wrapRef} id="atmosphere-showcases" className="atm-wrap">
      {banners.slice(0, split).map((b) => (
        <AtmosphereBanner key={b.id} data={b} currency={currency} onQuickView={onQuickView} />
      ))}
      {children}
      {banners.slice(split).map((b) => (
        <AtmosphereBanner key={b.id} data={b} currency={currency} onQuickView={onQuickView} />
      ))}
    </div>
  );
};
