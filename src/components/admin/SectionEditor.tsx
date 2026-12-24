"use client";

/* eslint-disable @next/next/img-element -- thumbnail previews of arbitrary URLs */

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { resetSectionAction, saveSectionAction } from "@/app/admin/actions";
import { SchemaForm } from "@/components/admin/SchemaForm";
import { siteContentSchemas, type SiteContent, type SiteContentKey } from "@/lib/site-content/schema";
import type { SectionStatus } from "@/lib/server/site-content";

export type QuickPresetOption = {
  label: string;
  href: string;
  image: string;
  kind: "Category" | "Collection";
};

export function SectionEditor<K extends SiteContentKey>({
  sectionKey,
  title,
  description,
  initial,
  status,
  siteWide = false,
  back,
  quickPresets,
}: {
  /** The list this section is managed from (none for a section with its own menu item). */
  back?: { href: string; label: string } | null;
  /** Shown on every page and reached from its own menu item, not the homepage list. */
  siteWide?: boolean;
  sectionKey: K;
  title: string;
  description: string;
  initial: SiteContent[K];
  status: SectionStatus;
  /** Existing categories/collections that can be added in one click (used on Popular categories). */
  quickPresets?: QuickPresetOption[];
}) {
  const router = useRouter();
  const [value, setValue] = useState<unknown>(initial);
  const [saved, setSaved] = useState<unknown>(initial);
  const [presetQuery, setPresetQuery] = useState("");
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  const popularItems = useMemo(() => {
    if (sectionKey !== "popularCategories") return [];
    const obj = value as { items?: { label: string; href: string; image: string }[] };
    return Array.isArray(obj.items) ? obj.items : [];
  }, [sectionKey, value]);
  const usedHrefs = useMemo(() => new Set(popularItems.map((i) => i.href)), [popularItems]);
  const filteredPresets = useMemo(() => {
    if (!quickPresets) return [];
    const q = presetQuery.trim().toLowerCase();
    return quickPresets.filter(
      (p) => !q || p.label.toLowerCase().includes(q) || p.href.toLowerCase().includes(q) || p.kind.toLowerCase().includes(q),
    );
  }, [quickPresets, presetQuery]);

  const addPreset = (preset: QuickPresetOption) => {
    if (usedHrefs.has(preset.href) || popularItems.length >= 20) return;
    setValue((prev: unknown) => {
      const obj = (prev ?? {}) as { items?: { label: string; href: string; image: string }[] };
      const items = Array.isArray(obj.items) ? obj.items : [];
      return {
        ...obj,
        items: [...items, { label: preset.label, href: preset.href, image: preset.image }],
      };
    });
  };

  const save = () =>
    startTransition(async () => {
      const result = await saveSectionAction(sectionKey, value);
      if (result.ok) {
        setSaved(value);
        setMessage({ kind: "ok", text: "Saved. The website now shows this version." });
        router.refresh();
      } else {
        setMessage({ kind: "error", text: result.message });
      }
    });

  const reset = () => {
    if (!confirm(`Reset “${title}” to the original website design? Your edits to this section will be removed.`)) return;
    startTransition(async () => {
      const result = await resetSectionAction(sectionKey);
      if (result.ok) {
        // Reload so the form shows the original values the server now returns.
        window.location.reload();
      } else {
        setMessage({ kind: "error", text: result.message });
      }
    });
  };

  return (
    <div className="adm-editor">
      <header className="adm-page-head adm-sticky">
        <div>
          {back && (
            <Link href={back.href} className="adm-back">
              ← {back.label}
            </Link>
          )}
          <h1>{title}</h1>
          <p className="adm-muted">
            {description}
            {" · "}
            {status
              ? `Edited ${new Date(status.updatedAt).toLocaleString("en-IN")}${status.updatedBy ? ` by ${status.updatedBy}` : ""}`
              : "Showing the original design"}
          </p>
        </div>
        <span className="adm-row">
          <a
            href={
              sectionKey === "showroomPage"
                ? "/furniture-showroom-kurnool"
                : sectionKey === "internationalPage"
                  ? "/international"
                  : "/"
            }
            target="_blank"
            rel="noreferrer"
            className="adm-btn adm-btn--ghost"
          >
            View site ↗
          </a>
          {status && (
            <button type="button" className="adm-btn adm-btn--ghost" disabled={pending} onClick={reset}>
              Reset to original
            </button>
          )}
          <button type="button" className="adm-btn adm-btn--ghost" disabled={!dirty || pending} onClick={() => setValue(saved)}>
            Discard
          </button>
          <button type="button" className="adm-btn adm-btn--primary" disabled={!dirty || pending} onClick={save}>
            {pending ? "Saving…" : "Save & publish"}
          </button>
        </span>
      </header>

      {message && (
        <p className={`adm-alert adm-alert--${message.kind === "ok" ? "ok" : "error"}`} role="status">
          {message.text}
        </p>
      )}

      {quickPresets && quickPresets.length > 0 && sectionKey === "popularCategories" && (
        <div className="adm-card" style={{ display: "grid", gap: "0.75rem", marginBottom: "1rem" }}>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
            <div>
              <strong>Add from existing Categories &amp; Collections</strong>
              <p className="adm-muted" style={{ fontSize: "0.82rem", marginTop: "0.15rem" }}>
                One click fills in the Name, Link, and Circle photo automatically ({popularItems.length} / 20 used).
              </p>
            </div>
            <input
              type="search"
              placeholder="Filter categories or collections…"
              value={presetQuery}
              onChange={(e) => setPresetQuery(e.target.value)}
              style={{
                minWidth: "230px",
                padding: "0.45rem 0.7rem",
                borderRadius: "8px",
                border: "1px solid var(--adm-border-strong)",
                background: "#fff",
              }}
            />
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
              gap: "0.5rem",
              maxHeight: "260px",
              overflowY: "auto",
            }}
          >
            {filteredPresets.map((preset) => {
              const added = usedHrefs.has(preset.href);
              const full = popularItems.length >= 20;
              return (
                <button
                  key={`${preset.kind}-${preset.href}`}
                  type="button"
                  disabled={added || full}
                  onClick={() => addPreset(preset)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    padding: "0.45rem 0.6rem",
                    borderRadius: "8px",
                    border: "1px solid var(--adm-border)",
                    background: added ? "var(--adm-ok-bg)" : "#fff",
                    textAlign: "left",
                    cursor: added || full ? "default" : "pointer",
                  }}
                >
                  {preset.image ? (
                    <img
                      src={preset.image}
                      alt=""
                      style={{ width: "36px", height: "36px", borderRadius: "50%", objectFit: "cover", flexShrink: 0 }}
                    />
                  ) : (
                    <span
                      style={{
                        width: "36px",
                        height: "36px",
                        borderRadius: "50%",
                        background: "var(--adm-bg)",
                        flexShrink: 0,
                      }}
                    />
                  )}
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <strong style={{ display: "block", fontSize: "0.84rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {preset.label}
                    </strong>
                    <small className="adm-muted" style={{ fontSize: "0.72rem" }}>
                      {preset.kind} · {added ? "Added ✓" : "+ Add"}
                    </small>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="adm-card">
        <SchemaForm schema={siteContentSchemas[sectionKey]} value={value} onChange={setValue} />
      </div>
    </div>
  );
}
