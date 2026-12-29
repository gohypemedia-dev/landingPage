"use client";

import { useEffect } from "react";

const PROTECTED_SELECTOR =
  "img, picture, video, canvas, .wm-img, .atm-card__image, .pd-main, .pd-callouts-img, .modal-gallery-main";

function isProtectedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest(PROTECTED_SELECTOR));
}

/**
 * Storefront-only deterrence against casual image saving:
 * blocks right-click menus and dragging on photos, plus Save Page / View Source shortcuts.
 * Mounted inside <StorefrontOnly> so /admin and the Media Library are unaffected.
 */
export function ImageProtection() {
  useEffect(() => {
    const onContextMenu = (e: MouseEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };

    const onDragStart = (e: DragEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      const key = e.key.toLowerCase();
      // Block Save Page (Ctrl/Cmd+S, Ctrl/Cmd+Shift+S) and View Source (Ctrl/Cmd+U)
      if (key === "s" || key === "u") {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", onContextMenu);
    document.addEventListener("dragstart", onDragStart);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu);
      document.removeEventListener("dragstart", onDragStart);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
