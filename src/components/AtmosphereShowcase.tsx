"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useInView, useScroll, useTransform, type MotionValue } from "framer-motion";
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
// drifts slowly (parallax on desktop), the title reveals letter by letter, and
// the product column keeps moving by itself until you grab it.
// On mobile, sticky cards glide smoothly over each other while the covered card
// gently scales back and dims for silky 60fps depth.
const AtmosphereBanner: React.FC<{
  data: BannerData;
  currency: CurrencyCode;
  onQuickView: (p: Product) => void;
  index: number;
  total: number;
  stackProgress: MotionValue<number>;
}> = ({ data, currency, onQuickView, index, total, stackProgress }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const isMobile = useMediaQuery("(max-width: 900px)");
  const inView = useInView(frameRef, { margin: "160px 0px 160px 0px" });
  const [revealed, setRevealed] = useState(false);

  // Reveal once when the banner first enters view, then keep it visible permanently.
  useEffect(() => {
    const el = frameRef.current;
    if (!el || revealed) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.45) {
          setRevealed(true);
          io.disconnect();
        }
      },
      { threshold: [0, 0.45, 1] }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [revealed]);

  // Desktop-only subtle parallax (disabled on mobile to avoid jitter during sticky stack)
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start end", "end start"] });
  const desktopImageY = useTransform(scrollYProgress, [0, 1], ["-6%", "6%"]);

  // Mobile-only silky depth transition as the next card slides over this one
  const denom = Math.max(1, total - 1);
  const start = index / denom;
  const end = Math.min(1, (index + 1) / denom);
  const hasNext = index < total - 1;
  const mobileScale = useTransform(stackProgress, [start, end], hasNext ? [1, 0.94] : [1, 1]);
  const mobileDim = useTransform(stackProgress, [start, end], hasNext ? [0, 0.35] : [0, 0]);

  const isLeft = data.side === "left";
  const cards = data.products.map((p) => (
    <BannerProductCard key={p.id} product={p} currency={currency} onQuickView={onQuickView} />
  ));

  return (
    <section ref={sectionRef} className="atm-banner" aria-label={data.title}>
      <motion.div
        ref={frameRef}
        className="atm-frame"
        style={{
          backgroundColor: data.bg,
          scale: isMobile ? mobileScale : 1,
          transformOrigin: "center top",
        }}
      >
        <motion.div className="atm-image" style={{ y: isMobile ? 0 : desktopImageY }}>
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
        {isMobile && hasNext && (
          <motion.div
            className="atm-stack-dim"
            aria-hidden="true"
            style={{ opacity: mobileDim }}
          />
        )}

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
      </motion.div>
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

  // Track overall progress on the non-sticky wrapper for jitter-free mobile card stacking
  const wrapRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress: stackProgress } = useScroll({
    target: wrapRef,
    offset: ["start start", "end end"],
  });

  // Phone-only (<= 640px): one swipe or scroll moves cleanly to the next/previous full banner.
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 640px)");
    const wrap = wrapRef.current;
    if (!wrap) return;

    let animating = false;
    let rafId = 0;

    const getAnchorTops = () => {
      const anchors = Array.from(wrap.querySelectorAll<HTMLElement>(".atm-snap-anchor"));
      return anchors.map((el) => Math.round(el.getBoundingClientRect().top + window.scrollY));
    };

    const glideTo = (targetY: number, duration = 520) => {
      if (animating) return;
      animating = true;
      cancelAnimationFrame(rafId);
      const startY = window.scrollY;
      const delta = targetY - startY;
      const startTime = performance.now();

      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        // Smooth ease-out quintic for a silky native card-deck feel
        const eased = 1 - Math.pow(1 - t, 5);
        window.scrollTo(0, startY + delta * eased);
        if (t < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          // Small cooldown so momentum doesn't skip two cards at once
          setTimeout(() => {
            animating = false;
          }, 120);
        }
      };
      rafId = requestAnimationFrame(step);
    };

    const handleStep = (dir: 1 | -1): boolean => {
      if (!mq.matches) return false;
      if (animating) return true;
      const tops = getAnchorTops();
      if (tops.length < 2) return false;
      const y = window.scrollY;
      const first = tops[0];
      const last = tops[tops.length - 1];
      // Outside the banner stack: let normal scrolling take over
      if (y < first - 30 || y > last + 30) return false;

      // Nearest current banner index
      let idx = 0;
      let best = Infinity;
      tops.forEach((top, i) => {
        const d = Math.abs(y - top);
        if (d < best) {
          best = d;
          idx = i;
        }
      });

      const next = idx + dir;
      // Allow smooth exit past the first or last banner
      if (next < 0 || next >= tops.length) return false;
      glideTo(tops[next]);
      return true;
    };

    let touchStartX = 0;
    let touchStartY = 0;
    let touchHandled = false;

    const onTouchStart = (e: TouchEvent) => {
      if (!mq.matches || e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
      touchHandled = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (!mq.matches || touchHandled || e.touches.length !== 1) return;
      const dx = touchStartX - e.touches[0].clientX;
      const dy = touchStartY - e.touches[0].clientY;
      // Keep horizontal swipes inside product reels working normally
      if (Math.abs(dx) > Math.abs(dy)) return;
      if (Math.abs(dy) < 28) return;
      const dir: 1 | -1 = dy > 0 ? 1 : -1;
      if (handleStep(dir)) {
        touchHandled = true;
        e.preventDefault();
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!mq.matches || Math.abs(e.deltaY) < 12) return;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
      if (handleStep(dir)) {
        e.preventDefault();
      }
    };

    wrap.addEventListener("touchstart", onTouchStart, { passive: true });
    wrap.addEventListener("touchmove", onTouchMove, { passive: false });
    wrap.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      cancelAnimationFrame(rafId);
      wrap.removeEventListener("touchstart", onTouchStart);
      wrap.removeEventListener("touchmove", onTouchMove);
      wrap.removeEventListener("wheel", onWheel);
    };
  }, []);

  // The optional children (Inspiration carousel) sit after the second banner.
  const split = Math.min(2, banners.length);

  return (
    <div id="atmosphere-showcases" ref={wrapRef} className="atm-wrap">
      {banners.slice(0, split).map((b, i) => (
        <React.Fragment key={b.id}>
          <span className="atm-snap-anchor" aria-hidden="true" />
          <AtmosphereBanner
            data={b}
            currency={currency}
            onQuickView={onQuickView}
            index={i}
            total={banners.length}
            stackProgress={stackProgress}
          />
        </React.Fragment>
      ))}
      {children}
      {banners.slice(split).map((b, j) => {
        const i = split + j;
        return (
          <React.Fragment key={b.id}>
            <span className="atm-snap-anchor" aria-hidden="true" />
            <AtmosphereBanner
              data={b}
              currency={currency}
              onQuickView={onQuickView}
              index={i}
              total={banners.length}
              stackProgress={stackProgress}
            />
          </React.Fragment>
        );
      })}
    </div>
  );
};
