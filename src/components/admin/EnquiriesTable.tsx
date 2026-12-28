"use client";

import { useState, useTransition } from "react";

import { deleteEnquiryAction, updateEnquiryStatusAction } from "@/app/admin/actions";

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

const STATUS_LABEL = { NEW: "New", CONTACTED: "Contacted", CLOSED: "Closed" } as const;
const isWhatsAppRow = (r: EnquiryRow) => Boolean(r.pagePath?.startsWith("whatsapp:"));
const displayPagePath = (p: string | null) => (p ? p.replace(/^whatsapp:/, "") : null);

export function EnquiriesTable({ initial }: { initial: EnquiryRow[] }) {
  const [rows, setRows] = useState(initial);
  const [filter, setFilter] = useState<"ALL" | "WHATSAPP" | EnquiryRow["status"]>("ALL");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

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
      if (result.ok) setRows((prev) => prev.filter((r) => r.id !== row.id));
      else setError(result.message);
    });
  };

  const waRows = rows.filter(isWhatsAppRow);
  const visible =
    filter === "ALL"
      ? rows
      : filter === "WHATSAPP"
        ? waRows
        : rows.filter((r) => r.status === filter);
  const whatsapp = (phone: string) => {
    const digits = phone.replace(/\D/g, "");
    return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
  };

  return (
    <>
      {error && <p className="adm-alert adm-alert--error">{error}</p>}
      <div className="adm-tabs" role="tablist">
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
                <th>Received</th>
                <th>{filter === "WHATSAPP" ? "Source / Page" : "Customer"}</th>
                <th>{filter === "WHATSAPP" ? "Channel" : "Looking for"}</th>
                <th>{filter === "WHATSAPP" ? "WhatsApp Message" : "Requirement"}</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {visible.map((r) => {
                const isWA = isWhatsAppRow(r);
                const page = displayPagePath(r.pagePath);
                const hasPhone = r.phone && r.phone.replace(/\D/g, "").length >= 7;
                return (
                  <tr key={r.id} className={r.status === "NEW" ? "is-new" : ""}>
                    <td>{new Date(r.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</td>
                    <td>
                      {isWA ? (
                        <>
                          <span
                            className="adm-pill"
                            style={{ background: "#e7f6ee", color: "#157343", marginBottom: "0.2rem", display: "inline-block" }}
                          >
                            WhatsApp
                          </span>
                          <br />
                          <strong>{r.category ?? "WhatsApp"}</strong>
                          {page && (
                            <>
                              <br />
                              <small className="adm-muted">{page}</small>
                            </>
                          )}
                        </>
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
                    <td>
                      {isWA ? (
                        <span className="adm-muted">Sent to WhatsApp</span>
                      ) : (
                        (r.category ?? "—")
                      )}
                    </td>
                    <td className="adm-wrap" style={{ whiteSpace: "pre-line", maxWidth: "420px" }}>
                      {r.requirement || "—"}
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
                      <button type="button" className="adm-btn adm-btn--small adm-btn--danger" onClick={() => remove(r)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
