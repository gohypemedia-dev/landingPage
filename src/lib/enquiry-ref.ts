/**
 * Builds a short, deterministic, non-editable Reference ID from an enquiry's
 * immutable database ID and creation date (zero migration needed; works for
 * both existing and new records).
 *
 * Example:
 * - Form enquiry:  MFW-2812-A7F3C2
 * - WhatsApp log:  WA-2812-9D14E8
 */
export function getEnquiryRefId(id: string, createdAt: string | Date, isWhatsApp = false): string {
  const date = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const dd = String(date.getDate()).padStart(2, "0");
  const mm = String(date.getMonth() + 1).padStart(2, "0");

  // Deterministic 32-bit FNV-1a hash of the immutable CUID primary key
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const code = (hash >>> 0).toString(36).toUpperCase().padStart(6, "0").slice(-6);
  const prefix = isWhatsApp ? "WA" : "MFW";
  return `${prefix}-${dd}${mm}-${code}`;
}
