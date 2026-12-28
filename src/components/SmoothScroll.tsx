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

  // Scroll to the top on every route change (unless a #hash anchor is present)
  // and re-measure Lenis scroll height so the new page starts cleanly at y = 0.
  const prevPathnameRef = useRef<string | null>(null);
  useEffect(() => {
    const isRouteChange = prevPathnameRef.current !== null && prevPathnameRef.current !== pathname;
    prevPathnameRef.current = pathname;

    const resetTop = () => {
      if (window.location.hash) return;
      lenisRef.current?.scrollTo(0, { immediate: true, force: true });
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    if (isRouteChange) resetTop();

    const raf1 = requestAnimationFrame(() => {
      if (isRouteChange) resetTop();
      lenisRef.current?.resize();
    });
    return () => cancelAnimationFrame(raf1);
  }, [pathname]);

  return null;
};
