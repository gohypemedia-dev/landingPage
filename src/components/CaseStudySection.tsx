"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

import { useSiteContent } from "@/lib/site-content/context";

const SLIDE_INTERVAL_MS = 4000;
const TRANSITION_DURATION_MS = 900;

export const CaseStudySection: React.FC = () => {
  // Heading and photos come from Admin → Homepage sections → Our projects
  const { projects } = useSiteContent();
  const items = projects.items;
  const total = items.length;
  const canSlide = total > 1;

  // A copy of the last photo goes before the first and a copy of the first after
  // the last, so the slider loops seamlessly in both directions.
  const slides = canSlide ? [items[total - 1], ...items, items[0]] : items;

  // Position in `slides`; with clones, the first real photo is at 1.
  const [position, setPosition] = useState(canSlide ? 1 : 0);
  const [animate, setAnimate] = useState(true);
  // Bumped on every arrow click so the auto-advance timer restarts.
  const [manualTick, setManualTick] = useState(0);

  const active = canSlide ? (position - 1 + total) % total : 0;

  const go = (dir: number) => {
    // Ignore clicks while parked on a clone, waiting to jump back.
    if (!canSlide || position <= 0 || position >= total + 1) return;
    setAnimate(true);
    setPosition((p) => p + dir);
  };

  // Landing on a clone: jump to the matching real photo without animating.
  const snapFromClone = () => {
    if (!canSlide) return;
    if (position >= total + 1) {
      setAnimate(false);
      setPosition(1);
    } else if (position <= 0) {
      setAnimate(false);
      setPosition(total);
    }
  };

  // Turn animation back on after a jump has been painted.
  useEffect(() => {
    if (animate) return;
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setAnimate(true)));
    return () => cancelAnimationFrame(id);
  }, [animate]);

  // Safety net if transitionend does not fire (e.g. tab in the background).
  useEffect(() => {
    if (!canSlide || (position > 0 && position < total + 1)) return;
    const id = window.setTimeout(snapFromClone, TRANSITION_DURATION_MS + 60);
    return () => window.clearTimeout(id);
  });

  // Auto-advance; restarts after every arrow click.
  useEffect(() => {
    if (!canSlide) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const interval = window.setInterval(() => {
      if (document.hidden) return;
      setAnimate(true);
      setPosition((p) => (p <= 0 || p >= total + 1 ? p : p + 1));
    }, SLIDE_INTERVAL_MS);

    return () => window.clearInterval(interval);
  }, [canSlide, total, manualTick]);

  if (total === 0) return null;

  const navigate = (dir: number) => {
    go(dir);
    setManualTick((t) => t + 1);
  };

  return (
    <section className="cs-section" aria-labelledby="cs-heading" aria-roledescription="carousel">
      <h2 id="cs-heading" className="cs-heading">
        {projects.heading}
      </h2>

      <div className="cs-stage">
        <div
          className="cs-track"
          style={{
            transform: `translate3d(-${position * 100}%, 0, 0)`,
            transition: animate ? `transform ${TRANSITION_DURATION_MS}ms cubic-bezier(0.25, 1, 0.5, 1)` : "none",
          }}
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget) snapFromClone();
          }}
        >
          {slides.map((item, index) => {
            const isClone = canSlide && (index === 0 || index === total + 1);
            const isActive = index === position;

            return (
              <div
                key={isClone ? `clone-${index}` : `slide-${index}`}
                className={`cs-slide${isActive ? " is-active" : ""}`}
                aria-hidden={!isActive}
              >
                <Image
                  src={item.image.src}
                  alt={isClone ? "" : item.image.alt}
                  fill
                  sizes="100vw"
                  priority={index <= 2}
                  loading={index <= 2 ? "eager" : "lazy"}
                  style={{
                    objectFit: "cover",
                    objectPosition: item.objectPosition || "center",
                  }}
                />
              </div>
            );
          })}
        </div>

        {canSlide && (
          <>
            <button
              type="button"
              className="cs-arrow cs-arrow--prev"
              onClick={() => navigate(-1)}
              aria-label="Previous project"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button
              type="button"
              className="cs-arrow cs-arrow--next"
              onClick={() => navigate(1)}
              aria-label="Next project"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <p className="cs-counter" aria-live="polite">
              {active + 1} / {total}
            </p>
          </>
        )}
      </div>
    </section>
  );
};
