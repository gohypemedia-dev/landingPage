"use client";

/* eslint-disable @next/next/img-element -- product thumbnails from catalog */

import { useEffect, useMemo, useState, useTransition } from "react";

import { deleteEnquiryAction, updateEnquiryStatusAction } from "@/app/admin/actions";
import { getEnquiryRefId } from "@/lib/enquiry-ref";

export type EnquiryRow = {
  id: string;
  name: string;
  phone: string;
  category: string | null;
  requirement: string | null;
  pagePath: string | null;
  status: "NEW" | "CONTACTED" | "CLOSED";
  createdAt: string;
};

export type EnquiryProductRef = {
  id: string;
  name: string;
  image: string;
  priceINR: number;
};

type ParsedWAItem = {
  name: string;
  meta: string[];
  product?: EnquiryProductRef;
  href?: string;
};

type ParsedWA = {
  items: ParsedWAItem[];
  total: string | null;
  raw: string;
};

const cleanMd = (s: string) => s.replace(/\*/g, "").trim();

function parseWhatsAppMessage(raw: string | null, byId: Map<string, EnquiryProductRef>, allProducts: EnquiryProductRef[]): ParsedWA {
  const text = (raw ?? "").trim();
  if (!text) return { items: [], total: null, raw: "" };

  const matchProductByName = (label: string): EnquiryProductRef | undefined => {
    const target = cleanMd(label)
      .replace(/×\s*\d+$/i, "")
      .replace(/\s*\([^)]*\)\s*$/, "")
      .trim()
      .toLowerCase();
    if (!target || target.length < 4) return undefined;
    return (
      allProducts.find((p) => p.name.toLowerCase() === target) ??
      allProducts.find((p) => target.includes(p.name.toLowerCase()) || p.name.toLowerCase().includes(target))
    );
  };

  const items: ParsedWAItem[] = [];
  let total: string | null = null;

  // Match only a standalone "Estimated Enquiry Value:", "Estimated Total:", or "Total:" line (never "Subtotal:" inside an item)
  const totalMatch = text.match(/^\*?(?:Estimated Enquiry Value|Estimated Total|Total):\*?\s*\*?([^\n]+)/im);
  if (totalMatch) total = cleanMd(totalMatch[1]);

  // 1. New multi-item numbered format: "*1. Name*\n• Finish: ...\n• Qty: ...\n• Link: .../product/<id>"
  const lines = text.split(/\r?\n/);
  let current: ParsedWAItem | null = null;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Numbered header
    const numMatch = line.match(/^\*?(\d+)\.\s+(.+?)\*?$/);
    if (numMatch) {
      if (current) items.push(current);
      const body = cleanMd(numMatch[2]);
      // Handle legacy single-line format: "Name (Finish) x 1 = ₹62,000"
      const legacyMatch = body.match(/^(.+?)\s*\(([^)]+)\)\s*x\s*(\d+)\s*=\s*(.+)$/i);
      if (legacyMatch) {
        const name = legacyMatch[1].trim();
        const product = matchProductByName(name);
        current = {
          name: product?.name ?? name,
          meta: [`Finish: ${legacyMatch[2].trim()}`, `Qty: ${legacyMatch[3].trim()}`, legacyMatch[4].trim()],
          product,
          href: product ? `/product/${product.id}` : undefined,
        };
      } else {
        const product = matchProductByName(body);
        current = {
          name: product?.name ?? body,
          meta: [],
          product,
          href: product ? `/product/${product.id}` : undefined,
        };
      }
      continue;
    }

    if (/^-{3,}$/.test(line) || /^(Estimated Enquiry Value|Estimated Total|Total|Please confirm|Please share)/i.test(cleanMd(line))) {
      if (current) {
        items.push(current);
        current = null;
      }
      continue;
    }

    // Bullet inside numbered block OR single-product inquiry bullets
    const bulletMatch = line.match(/^•\s*\*?([^:*]+):\*?\s*(.+)$/);
    if (bulletMatch) {
      const key = cleanMd(bulletMatch[1]).toLowerCase();
      const val = cleanMd(bulletMatch[2]);
      if (key === "product") {
        if (current) items.push(current);
        const product = matchProductByName(val);
        current = {
          name: product?.name ?? val,
          meta: [],
          product,
          href: product ? `/product/${product.id}` : undefined,
        };
      } else if (key === "link") {
        const slugMatch = val.match(/\/product\/([^/?#\s]+)/);
        if (slugMatch && current) {
          const found = byId.get(slugMatch[1]);
          if (found) current.product = found;
          current.href = `/product/${slugMatch[1]}`;
        }
      } else if (current) {
        current.meta.push(`${cleanMd(bulletMatch[1])}: ${val}`);
      }
    }
  }
  if (current) items.push(current);

  // Fallback: single-product URL or product name mention anywhere in older messages
  if (items.length === 0) {
    const urlMatch = text.match(/\/product\/([^/?#\s]+)/);
    const oldProdMatch = text.match(/Product:\s*(.+)/i) ?? text.match(/interested in:\s*([^\n.(]+)/i);
    if (urlMatch) {
      const found = byId.get(urlMatch[1]);
      items.push({
        name: found?.name ?? (oldProdMatch ? cleanMd(oldProdMatch[1]) : urlMatch[1]),
        meta: [],
        product: found,
        href: `/product/${urlMatch[1]}`,
      });
    } else if (oldProdMatch) {
      const label = cleanMd(oldProdMatch[1]);
      const found = matchProductByName(label);
      if (found) {
        items.push({
          name: found.name,
          meta: [],
          product: found,
          href: `/product/${found.id}`,
        });
      }
    }
  }

  return { items, total, raw: text };
}

const STATUS_LABEL = { NEW: "New", CONTACTED: "Contacted", CLOSED: "Closed" } as const;
const isWhatsAppRow = (r: EnquiryRow) => Boolean(r.pagePath?.startsWith("whatsapp:"));
const displayPagePath = (p: string | null) => (p ? p.replace(/^whatsapp:/, "") : null);

export function EnquiriesTable({
  initial,
  products = [],
}: {
  initial: EnquiryRow[];
  products?: EnquiryProductRef[];
}) {
  const [rows, setRows] = useState(initial);
  const [filter, setFilter] = useState<"ALL" | "WHATSAPP" | EnquiryRow["status"]>("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [copiedRef, setCopiedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const refOf = (r: EnquiryRow) => getEnquiryRefId(r.id, r.createdAt, isWhatsAppRow(r));

  const copyRef = async (ref: string) => {
    try {
      await navigator.clipboard.writeText(ref);
      setCopiedRef(ref);
      setTimeout(() => setCopiedRef((cur) => (cur === ref ? null : cur)), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const selectedRow = useMemo(() => rows.find((r) => r.id === selectedId) ?? null, [rows, selectedId]);

  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedId(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId]);

  const setStatus = (row: EnquiryRow, status: EnquiryRow["status"]) => {
    setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, status } : r)));
    startTransition(async () => {
      const result = await updateEnquiryStatusAction(row.id, status);
      if (!result.ok) {
        setError(result.message);
        setRows((prev) => prev.map((r) => (r.id === row.id ? row : r)));
      }
    });
  };

  const remove = (row: EnquiryRow) => {
    const label = isWhatsAppRow(row) ? `this WhatsApp log (${row.category ?? "WhatsApp"})` : `the enquiry from ${row.name}`;
    if (!confirm(`Delete ${label}?`)) return;
    startTransition(async () => {
      const result = await deleteEnquiryAction(row.id);
      if (result.ok) {
        setRows((prev) => prev.filter((r) => r.id !== row.id));
        if (selectedId === row.id) setSelectedId(null);
      } else {
        setError(result.message);
      }
    });
  };

  const waRows = rows.filter(isWhatsAppRow);
  const visible = useMemo(() => {
    const byTab =
      filter === "ALL"
        ? rows
        : filter === "WHATSAPP"
          ? waRows
          : rows.filter((r) => r.status === filter);
    const q = query.trim().toLowerCase();
    if (!q) return byTab;
    return byTab.filter((r) => {
      const ref = refOf(r).toLowerCase();
      return (
        ref.includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.phone.toLowerCase().includes(q) ||
        (r.category ?? "").toLowerCase().includes(q) ||
        (r.requirement ?? "").toLowerCase().includes(q)
      );
    });
  }, [rows, waRows, filter, query]);
  const whatsapp = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
  };

  const selectedParsed =
    selectedRow && isWhatsAppRow(selectedRow)
      ? parseWhatsAppMessage(selectedRow.requirement, productById, products)
      : null;

  return (
    <>
      {error && <p className="adm-alert adm-alert--error">{error}</p>}
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", marginBottom: "0.85rem" }}>
        <div className="adm-tabs" role="tablist" style={{ marginBottom: 0 }}>
          {(["ALL", "WHATSAPP", "NEW", "CONTACTED", "CLOSED"] as const).map((f) => {
            const count =
              f === "ALL"
                ? rows.length
                : f === "WHATSAPP"
                  ? waRows.length
                  : rows.filter((r) => r.status === f).length;
            const label =
              f === "ALL" ? "All" : f === "WHATSAPP" ? "WhatsApp" : STATUS_LABEL[f];
            return (
              <button key={f} type="button" role="tab" aria-selected={filter === f} className={filter === f ? "is-active" : ""} onClick={() => setFilter(f)}>
                {label} ({count})
              </button>
            );
          })}
        </div>

        <input
          type="search"
          placeholder="Search Ref ID, name, phone or product…"
          aria-label="Search enquiries"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            minWidth: "250px",
            padding: "0.45rem 0.75rem",
            borderRadius: "8px",
            border: "1px solid var(--adm-border-strong)",
            background: "#fff",
            fontSize: "0.84rem",
          }}
        />
      </div>

      {visible.length === 0 ? (
        <p className="adm-muted">
          {filter === "WHATSAPP"
            ? "No WhatsApp submissions yet. Any click on Inquiry / WhatsApp buttons, Cart Inquiry List, Wishlist, or Newsletter will appear here."
            : "No enquiries here yet. They appear when visitors submit the inquiry form on the website."}
        </p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Ref ID</th>
                <th>Received</th>
                <th>{filter === "WHATSAPP" ? "Source" : "Customer"}</th>
                <th>Summary</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const isWA = isWhatsAppRow(r);
                const refId = refOf(r);
                const hasPhone = r.phone && r.phone.replace(/\D/g, "").length >= 7;
                const parsed = isWA ? parseWhatsAppMessage(r.requirement, productById, products) : null;
                const firstItem = parsed?.items[0];
                const extraCount = parsed && parsed.items.length > 1 ? parsed.items.length - 1 : 0;
                return (
                  <tr key={r.id} className={r.status === "NEW" ? "is-new" : ""}>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <code
                        title="System-generated reference ID (read-only)"
                        style={{
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          letterSpacing: "0.03em",
                          color: "var(--adm-navy)",
                          background: "#f2efe9",
                          padding: "0.2rem 0.45rem",
                          borderRadius: "6px",
                          userSelect: "all",
                        }}
                      >
                        {refId}
                      </code>
                    </td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {new Date(r.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                    <td>
                      {isWA ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                          <span
                            className="adm-pill"
                            style={{ background: "#e7f6ee", color: "#157343" }}
                          >
                            WhatsApp
                          </span>
                          <strong>{r.category ?? "WhatsApp"}</strong>
                        </div>
                      ) : (
                        <>
                          <strong>{r.name}</strong>
                          <br />
                          {hasPhone ? (
                            <a href={whatsapp(r.phone)} target="_blank" rel="noreferrer">
                              {r.phone}
                            </a>
                          ) : (
                            <span className="adm-muted">{r.phone}</span>
                          )}
                        </>
                      )}
                    </td>
                    <td className="adm-wrap">
                      {isWA && firstItem ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                          {firstItem.product?.image && (
                            <img
                              src={firstItem.product.image}
                              alt={firstItem.name}
                              style={{
                                width: "38px",
                                height: "38px",
                                borderRadius: "6px",
                                objectFit: "cover",
                                flexShrink: 0,
                                border: "1px solid var(--adm-border)",
                              }}
                            />
                          )}
                          <div style={{ minWidth: 0 }}>
                            <strong style={{ fontSize: "0.85rem", display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: "240px" }}>
                              {firstItem.name}
                            </strong>
                            <small className="adm-muted">
                              {extraCount > 0 ? `+${extraCount} more` : ""}
                              {extraCount > 0 && parsed?.total ? " · " : ""}
                              {parsed?.total ? `Total ${parsed.total}` : ""}
                            </small>
                          </div>
                        </div>
                      ) : isWA ? (
                        <span className="adm-muted" style={{ fontSize: "0.85rem" }}>
                          {(r.requirement ?? "WhatsApp inquiry").slice(0, 60)}
                          {(r.requirement?.length ?? 0) > 60 ? "…" : ""}
                        </span>
                      ) : (
                        <div>
                          <strong style={{ fontSize: "0.85rem" }}>{r.category ?? "—"}</strong>
                          {r.requirement && (
                            <>
                              <br />
                              <small className="adm-muted">
                                {r.requirement.slice(0, 50)}
                                {r.requirement.length > 50 ? "…" : ""}
                              </small>
                            </>
                          )}
                        </div>
                      )}
                    </td>
                    <td>
                      <select
                        aria-label={`Status of ${r.name}'s enquiry`}
                        value={r.status}
                        onChange={(e) => setStatus(r, e.target.value as EnquiryRow["status"])}
                      >
                        {Object.entries(STATUS_LABEL).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      <span className="adm-row" style={{ flexWrap: "nowrap" }}>
                        <button
                          type="button"
                          className="adm-btn adm-btn--small adm-btn--primary"
                          onClick={() => setSelectedId(r.id)}
                        >
                          View
                        </button>
                        <button
                          type="button"
                          className="adm-btn adm-btn--small adm-btn--danger"
                          onClick={() => remove(r)}
                        >
                          Delete
                        </button>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {selectedRow && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Enquiry details"
          onClick={() => setSelectedId(null)}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(16, 45, 64, 0.45)",
            display: "grid",
            placeItems: "center",
            padding: "1rem",
          }}
        >
          <div
            className="adm-card"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: "100%",
              maxWidth: "600px",
              maxHeight: "88vh",
              overflowY: "auto",
              display: "grid",
              gap: "1rem",
              padding: "1.35rem 1.5rem",
              boxShadow: "0 24px 60px rgba(0, 0, 0, 0.22)",
            }}
          >
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "1rem" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                  {isWhatsAppRow(selectedRow) ? (
                    <span className="adm-pill" style={{ background: "#e7f6ee", color: "#157343" }}>
                      WhatsApp
                    </span>
                  ) : (
                    <span className="adm-pill">Enquiry Form</span>
                  )}
                  <h2 style={{ margin: 0 }}>
                    {isWhatsAppRow(selectedRow) ? (selectedRow.category ?? "WhatsApp Inquiry") : selectedRow.name}
                  </h2>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", marginTop: "0.4rem", flexWrap: "wrap" }}>
                  <code
                    title="System-generated reference ID (cannot be edited)"
                    style={{
                      fontSize: "0.78rem",
                      fontWeight: 700,
                      letterSpacing: "0.04em",
                      color: "var(--adm-navy)",
                      background: "#f2efe9",
                      padding: "0.2rem 0.55rem",
                      borderRadius: "6px",
                      border: "1px solid var(--adm-border)",
                      userSelect: "all",
                    }}
                  >
                    Ref: {refOf(selectedRow)}
                  </code>
                  <button
                    type="button"
                    className="adm-btn adm-btn--small adm-btn--ghost"
                    style={{ padding: "0.15rem 0.5rem", fontSize: "0.74rem" }}
                    onClick={() => copyRef(refOf(selectedRow))}
                  >
                    {copiedRef === refOf(selectedRow) ? "Copied ✓" : "Copy ID"}
                  </button>
                </div>
                <small className="adm-muted" style={{ display: "block", marginTop: "0.3rem" }}>
                  Received {new Date(selectedRow.createdAt).toLocaleString("en-IN", { dateStyle: "full", timeStyle: "short" })}
                  {displayPagePath(selectedRow.pagePath) ? ` · Page: ${displayPagePath(selectedRow.pagePath)}` : ""}
                </small>
              </div>
              <button
                type="button"
                className="adm-btn adm-btn--small adm-btn--ghost"
                aria-label="Close details"
                onClick={() => setSelectedId(null)}
              >
                ×
              </button>
            </div>

            {isWhatsAppRow(selectedRow) ? (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                {selectedParsed && selectedParsed.items.length > 0 && (
                  <div style={{ display: "grid", gap: "0.6rem" }}>
                    <strong style={{ fontSize: "0.85rem", color: "var(--adm-navy)" }}>
                      Products ({selectedParsed.items.length})
                    </strong>
                    {selectedParsed.items.map((item, idx) => (
                      <div
                        key={idx}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.85rem",
                          padding: "0.65rem 0.75rem",
                          borderRadius: "10px",
                          border: "1px solid var(--adm-border)",
                          background: "#faf9f6",
                        }}
                      >
                        {item.product?.image ? (
                          <img
                            src={item.product.image}
                            alt={item.name}
                            style={{
                              width: "68px",
                              height: "68px",
                              borderRadius: "8px",
                              objectFit: "cover",
                              flexShrink: 0,
                              border: "1px solid var(--adm-border)",
                              background: "#fff",
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: "68px",
                              height: "68px",
                              borderRadius: "8px",
                              flexShrink: 0,
                              border: "1px dashed var(--adm-border-strong)",
                              background: "#f2efe9",
                              display: "grid",
                              placeItems: "center",
                              fontSize: "0.72rem",
                              color: "var(--adm-muted)",
                            }}
                          >
                            No img
                          </div>
                        )}
                        <div style={{ minWidth: 0, flex: 1, display: "grid", gap: "0.3rem" }}>
                          {item.href ? (
                            <a
                              href={item.href}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontWeight: 700, color: "var(--adm-navy)", textDecoration: "none" }}
                            >
                              {item.name} ↗
                            </a>
                          ) : (
                            <strong style={{ color: "var(--adm-navy)" }}>{item.name}</strong>
                          )}
                          {item.meta.length > 0 && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                              {item.meta.map((m, mi) => (
                                <span
                                  key={mi}
                                  style={{
                                    padding: "0.14rem 0.5rem",
                                    borderRadius: "999px",
                                    background: "#fff",
                                    border: "1px solid var(--adm-border)",
                                    fontSize: "0.75rem",
                                    fontWeight: 500,
                                  }}
                                >
                                  {m}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {selectedParsed?.total && (
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "0.65rem 0.85rem", borderRadius: "8px", background: "#e7f6ee", color: "#157343", fontWeight: 700 }}>
                    <span>Estimated Enquiry Value</span>
                    <span>{selectedParsed.total}</span>
                  </div>
                )}

                <div>
                  <strong style={{ fontSize: "0.85rem", color: "var(--adm-navy)", display: "block", marginBottom: "0.35rem" }}>
                    Full WhatsApp Message
                  </strong>
                  <pre
                    style={{
                      margin: 0,
                      padding: "0.75rem 0.9rem",
                      borderRadius: "8px",
                      border: "1px solid var(--adm-border)",
                      background: "var(--adm-bg)",
                      whiteSpace: "pre-wrap",
                      fontFamily: "var(--font-sans)",
                      fontSize: "0.82rem",
                      lineHeight: 1.5,
                    }}
                  >
                    {selectedRow.requirement || "—"}
                  </pre>
                </div>
              </div>
            ) : (
              <div style={{ display: "grid", gap: "0.75rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
                  <div style={{ padding: "0.65rem 0.8rem", borderRadius: "8px", background: "var(--adm-bg)" }}>
                    <small className="adm-muted">Customer Name</small>
                    <div style={{ fontWeight: 700 }}>{selectedRow.name}</div>
                  </div>
                  <div style={{ padding: "0.65rem 0.8rem", borderRadius: "8px", background: "var(--adm-bg)" }}>
                    <small className="adm-muted">Phone / WhatsApp</small>
                    <div style={{ fontWeight: 700 }}>
                      {selectedRow.phone && selectedRow.phone.replace(/\D/g, "").length >= 7 ? (
                        <a href={whatsapp(selectedRow.phone)} target="_blank" rel="noreferrer">
                          {selectedRow.phone} ↗
                        </a>
                      ) : (
                        selectedRow.phone
                      )}
                    </div>
                  </div>
                </div>
                <div style={{ padding: "0.65rem 0.8rem", borderRadius: "8px", background: "var(--adm-bg)" }}>
                  <small className="adm-muted">Looking For</small>
                  <div style={{ fontWeight: 700 }}>{selectedRow.category ?? "—"}</div>
                </div>
                <div style={{ padding: "0.65rem 0.8rem", borderRadius: "8px", background: "var(--adm-bg)" }}>
                  <small className="adm-muted">Requirement</small>
                  <div style={{ whiteSpace: "pre-line", marginTop: "0.2rem" }}>
                    {selectedRow.requirement || "No extra requirement provided."}
                  </div>
                </div>
              </div>
            )}

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap", paddingTop: "0.75rem", borderTop: "1px solid var(--adm-border)" }}>
              <label style={{ display: "inline-flex", alignItems: "center", gap: "0.5rem", fontWeight: 600, fontSize: "0.85rem" }}>
                Status:
                <select
                  value={selectedRow.status}
                  onChange={(e) => setStatus(selectedRow, e.target.value as EnquiryRow["status"])}
                >
                  {Object.entries(STATUS_LABEL).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </label>
              <span className="adm-row">
                {!isWhatsAppRow(selectedRow) && selectedRow.phone && selectedRow.phone.replace(/\D/g, "").length >= 7 && (
                  <a
                    href={whatsapp(selectedRow.phone)}
                    target="_blank"
                    rel="noreferrer"
                    className="adm-btn adm-btn--small adm-btn--primary"
                    style={{ background: "#18864B", borderColor: "#18864B" }}
                  >
                    Reply on WhatsApp ↗
                  </a>
                )}
                <button type="button" className="adm-btn adm-btn--small adm-btn--danger" onClick={() => remove(selectedRow)}>
                  Delete
                </button>
                <button type="button" className="adm-btn adm-btn--small" onClick={() => setSelectedId(null)}>
                  Close
                </button>
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
