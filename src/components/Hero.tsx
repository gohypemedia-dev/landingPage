"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useSiteContent } from "@/lib/site-content/context";

const EASE = [0.16, 1, 0.3, 1] as [number, number, number, number];

export const Hero: React.FC = () => {
  // Copy, videos and posters are edited in Admin → Homepage sections → Hero
  const { hero } = useSiteContent();
  const [isMounted, setIsMounted] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);

  // Scroll-linked cinematic scale & depth transition
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const videoScale = useTransform(scrollYProgress, [0, 1], [1, 0.94]);
  const videoRadius = useTransform(scrollYProgress, [0, 1], ["0px", "28px"]);
  const videoY = useTransform(scrollYProgress, [0, 1], ["0%", "15%"]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0px", "-45px"]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);

  useEffect(() => {
    setIsMounted(true);
    const mq = window.matchMedia("(max-width: 768px)");
    const syncViewport = () => setIsMobile(mq.matches);
    syncViewport();
    mq.addEventListener("change", syncViewport);
    return () => mq.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    if (isMobile === null) return;
    const video = isMobile ? mobileVideoRef.current : desktopVideoRef.current;
    if (!video) return;
    if (isMobile) {
      video.defaultPlaybackRate = 0.7;
      video.playbackRate = 0.7;
    }
    video.defaultMuted = true;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise.catch(() => {
        // Handled browser autoplay restrictions gracefully
      });
    }
  }, [isMobile]);

  return (
    <section id="hero" ref={containerRef} className="hero-section">
      {/* Scroll-Linked 3D Cinematic Video Stage */}
      <motion.div
        className="hero-video-wrapper"
        style={{
          scale: isMounted ? videoScale : 1,
          borderRadius: isMounted ? videoRadius : "0px",
          y: isMounted ? videoY : "0%",
          transformOrigin: "center center",
          overflow: "hidden",
        }}
      >
        {/* Only mount the video for the active viewport so mobile & desktop don't download both MP4s */}
        {isMobile === false && (
          <video
            ref={desktopVideoRef}
            src={hero.desktopVideo}
            poster={hero.desktopPoster || undefined}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            className="hero-video-element hero-video-desktop"
          />
        )}

        {isMobile === true && (
          <video
            ref={mobileVideoRef}
            src={hero.mobileVideo}
            poster={hero.mobilePoster || undefined}
            autoPlay
            loop
            muted
            playsInline
            preload="auto"
            aria-hidden="true"
            onLoadedMetadata={(e) => {
              e.currentTarget.defaultPlaybackRate = 0.7;
              e.currentTarget.playbackRate = 0.7;
            }}
            onPlay={(e) => {
              e.currentTarget.playbackRate = 0.7;
            }}
            className="hero-video-element hero-video-mobile"
          />
        )}

        {/* Ambient Film Vignette Gradient */}
        <div className="hero-video-overlay" />
      </motion.div>

      {/* Centred hero copy: eyebrow, large title, one button */}
      <div className="hero-content-container">
        <motion.div
          style={{
            y: isMounted ? textY : "0px",
            opacity: isMounted ? textOpacity : 1,
          }}
          className="hero-text-block"
        >
          <motion.span
            className="hero-eyebrow"
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease: EASE }}
          >
            {hero.eyebrow}
          </motion.span>

          <h1 className="hero-title" aria-label={hero.title}>
            {Array.from(hero.title).map((ch, i) => (
              <motion.span
                key={i}
                aria-hidden="true"
                className="hero-letter"
                initial={{ opacity: 0, y: 22 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.9, delay: 0.25 + i * 0.07, ease: EASE }}
              >
                {ch === " " ? "\u00A0" : ch}
              </motion.span>
            ))}
          </h1>
        </motion.div>

        <motion.div className="hero-cta-wrap" style={{ opacity: isMounted ? textOpacity : 1 }}>
          <motion.a
            href={hero.ctaHref}
            id="hero-shop-now-btn"
            className="hero-cta-btn"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 1.0, ease: EASE }}
          >
            <span>{hero.ctaText}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </motion.a>
        </motion.div>
      </div>
    </section>
  );
};
