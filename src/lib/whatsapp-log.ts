"use client";

export interface WhatsAppLogPayload {
  source: string;
  message: string;
  pagePath?: string;
}

/**
 * Records a WhatsApp click / send in Admin → Enquiries (WhatsApp tab).
 * Uses sendBeacon so opening WhatsApp is never delayed or blocked.
 */
export function logWhatsAppSubmission({ source, message, pagePath }: WhatsAppLogPayload): void {
  if (typeof window === "undefined") return;
  const payload = JSON.stringify({
    source: (source || "WhatsApp").slice(0, 120),
    message: (message || "").slice(0, 2000),
    pagePath: (pagePath || window.location.pathname).slice(0, 280),
  });

  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      if (navigator.sendBeacon("/api/whatsapp-log", blob)) return;
    }
  } catch {
    // Fall through to keepalive fetch
  }

  try {
    void fetch("/api/whatsapp-log", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload,
      keepalive: true,
    });
  } catch {
    // Never interrupt the visitor's WhatsApp action
  }
}
