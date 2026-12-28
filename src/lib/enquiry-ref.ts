/**
 * Builds the non-editable tracking Reference ID for an enquiry or WhatsApp log.
 *
 * Format:
 * - Popup form enquiry:  Vis-001-28122026
 * - WhatsApp log:        WA-002-28122026
 *
 * Uses Asia/Kolkata (IST) so DDMMYYYY matches the showroom's local date on UTC servers.
 */
export function formatEnquiryRefId(
  sequence: number,
  createdAt: string | Date,
  isWhatsApp = false,
): string {
  const date = typeof createdAt === "string" ? new Date(createdAt) : createdAt;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);

  const dd = parts.find((p) => p.type === "day")?.value ?? "01";
  const mm = parts.find((p) => p.type === "month")?.value ?? "01";
  const yyyy = parts.find((p) => p.type === "year")?.value ?? "2026";
  const seq = String(Math.max(1, Math.floor(sequence))).padStart(3, "0");
  const prefix = isWhatsApp ? "WA" : "Vis";

  return `${prefix}-${seq}-${dd}${mm}${yyyy}`;
}
