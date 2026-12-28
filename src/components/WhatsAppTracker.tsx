"use client";

import { useEffect } from "react";
import { logWhatsAppSubmission } from "@/lib/whatsapp-log";

function detectSource(anchor: HTMLAnchorElement, message: string): string {
  if (anchor.dataset.waSource) return anchor.dataset.waSource;
  if (anchor.closest(".mnav")) return "Mobile Menu";
  if (anchor.closest("footer")) return "Footer";
  if (anchor.closest(".pd-info, .pd-actions")) return "Product Detail Inquiry";
  if (anchor.closest(".audo-card-col, .cl-grid, .pr-track")) return "Product Card Inquiry";
  if (anchor.closest(".cc-signoff")) return "About Page";
  if (anchor.closest(".cl-enquire")) return "Category Inquiry";
  if (anchor.classList.contains("floating-wa") || anchor.getAttribute("aria-label")?.toLowerCase().includes("whatsapp")) {
    return "Floating WhatsApp";
  }
  if (/submitted an inquiry/i.test(message)) return "Popup Follow-up";
  return "WhatsApp Button";
}

/**
 * Passively captures clicks on any outbound https://wa.me/... link across the storefront
 * and logs them for Admin → Enquiries → WhatsApp. Never delays or blocks WhatsApp.
 */
export const WhatsAppTracker: React.FC = () => {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const anchor = target?.closest?.("a[href*='wa.me/']") as HTMLAnchorElement | null;
      if (!anchor) return;

      let message = "";
      try {
        const url = new URL(anchor.href);
        message = url.searchParams.get("text") ?? "";
      } catch {
        // Ignore malformed URLs
      }

      logWhatsAppSubmission({
        source: detectSource(anchor, message),
        message,
        pagePath: window.location.pathname,
      });
    };

    document.addEventListener("click", onClick, { capture: true, passive: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
};
