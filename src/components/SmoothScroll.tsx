"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

// Inertial page scrolling (mouse wheel / trackpad), like the reference site.
// Touch scrolling stays native; scrollable panels (drawers, modals) keep
// their own scroll thanks to allowNestedScroll.
export const SmoothScroll: React.FC = () => {
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      lerp: 0.075,
      smoothWheel: true,
      wheelMultiplier: 1,
      // Offset so same-page anchor jumps land below the floating navbar
      anchors: { offset: -90 },
      allowNestedScroll: true,
    });
    lenisRef.current = lenis;

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Re-measure scroll height when navigating between pages (e.g. to /furniture-showroom-kurnool)
  // and jump to the top when opening a product details page.
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      if (pathname?.startsWith("/product/") && !window.location.hash) {
        lenisRef.current?.scrollTo(0, { immediate: true });
        window.scrollTo(0, 0);
      }
      lenisRef.current?.resize();
    });
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  return null;
};
