"use client";

/* eslint-disable @next/next/img-element -- previews of uploaded or local images */

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { resetSectionAction, saveSectionAction } from "@/app/admin/actions";
import { MediaPicker } from "@/components/admin/MediaPicker";
import type { SectionStatus } from "@/lib/server/site-content";
import type { SiteContent } from "@/lib/site-content/schema";

type NewArrivalsPage = SiteContent["newArrivalsPage"];
type SectionKey = "international" | "living" | "bedroom";

export type NewArrivalsProductOption = {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  priceINR: number;
  categories: string[];
};

export type NewArrivalsCategoryOption = {
  slug: string;
  label: string;
};

export type NewArrivalsGroupOption = {
  slug: string;
  label: string;
  productIds: string[];
};

const MAX_PRODUCTS = 10;

const SECTION_META: { key: SectionKey; heading: string; hint: string }[] = [
  { key: "international", heading: "International Section", hint: "Choose up to 10 products to showcase in the International row." },
  { key: "living", heading: "Living Section", hint: "Choose up to 10 products to showcase in the Living row." },
  { key: "bedroom", heading: "Bedroom Section", hint: "Choose up to 10 products to showcase in the Bedroom row." },
];

const formatINR = (n: number) => (n > 0 ? `₹${n.toLocaleString("en-IN")}` : "Price on enquiry");

function BannerBox({ src, onPick }: { src: string; onPick: (url: string) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="adm-field">
      <label>Banner Image</label>
      <div style={{ display: "flex", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
        <div
          style={{
            width: "220px",
            height: "100px",
            borderRadius: "8px",
            overflow: "hidden",
            border: "1px solid var(--adm-border)",
            background: "#f2efe9",
            flexShrink: 0,
          }}
        >
          {src ? <img src={src} alt="New Arrivals banner" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setOpen(true)}>
            Upload / Change banner
          </button>
          <small className="adm-muted">Pick from Media library or upload a new photo</small>
        </div>
      </div>
      {open && (
        <MediaPicker
          kind="IMAGE"
          onSelect={(url) => {
            onPick(url);
            setOpen(false);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function SectionProductManager({
  sectionKey,
  heading,
  hint,
  section,
  products,
  categories,
  sectionGroups,
  productById,
  defaultIds,
  onChange,
}: {
  sectionKey: SectionKey;
  heading: string;
  hint: string;
  section: NewArrivalsPage[SectionKey];
  products: NewArrivalsProductOption[];
  categories: NewArrivalsCategoryOption[];
  sectionGroups: NewArrivalsGroupOption[];
  productById: Map<string, NewArrivalsProductOption>;
  defaultIds: string[];
  onChange: (patch: Partial<NewArrivalsPage[SectionKey]>) => void;
}) {
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState<"matching" | "all">("matching");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const defaultIdSet = useMemo(() => new Set(defaultIds), [defaultIds]);
  const selectedSet = useMemo(() => new Set(section.productIds), [section.productIds]);
  const isFull = section.productIds.length >= MAX_PRODUCTS;

  const useSectionGroups = scope === "matching" && sectionGroups.length > 0;
  const groupMemberSets = useMemo(
    () => new Map(sectionGroups.map((g) => [g.slug, new Set(g.productIds)])),
    [sectionGroups],
  );

  const categoryLabelBySlug = useMemo(
    () => new Map(categories.map((c) => [c.slug, c.label])),
    [categories],
  );

  // Products in current scope + search query
  const scopedProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (scope === "matching" && !q && defaultIdSet.size > 0 && !defaultIdSet.has(p.id)) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.categories.some((c) => {
          const label = categoryLabelBySlug.get(c) ?? "";
          return c.toLowerCase().includes(q) || label.toLowerCase().includes(q);
        }) ||
        sectionGroups.some((g) => g.label.toLowerCase().includes(q) && groupMemberSets.get(g.slug)?.has(p.id))
      );
    });
  }, [products, query, scope, defaultIdSet, categoryLabelBySlug, sectionGroups, groupMemberSets]);

  // Filter chips: matching sub-collections/categories (e.g. American, Malaysian, Italian, UK for International)
  // or all shop categories when viewing "All products".
  const categoryChips = useMemo(() => {
    if (useSectionGroups) {
      const scopedSet = new Set(scopedProducts.map((p) => p.id));
      return sectionGroups.map((g) => ({
        slug: g.slug,
        label: g.label,
        count: g.productIds.filter((id) => scopedSet.has(id)).length,
      }));
    }

    const counts = new Map<string, number>();
    for (const p of scopedProducts) {
      for (const slug of p.categories) {
        counts.set(slug, (counts.get(slug) ?? 0) + 1);
      }
    }
    const list: { slug: string; label: string; count: number }[] = [];
    for (const c of categories) {
      const count = counts.get(c.slug);
      if (count) list.push({ slug: c.slug, label: c.label, count });
    }
    // Include any product category slug missing from catalog.categories
    for (const [slug, count] of counts.entries()) {
      if (!categoryLabelBySlug.has(slug)) list.push({ slug, label: slug, count });
    }
    return list;
  }, [useSectionGroups, sectionGroups, scopedProducts, categories, categoryLabelBySlug]);

  // Group filtered products under their sub-collection (matching mode) or category heading (all products mode)
  const groupedProducts = useMemo(() => {
    if (useSectionGroups) {
      if (activeCategory !== "all") {
        const group = sectionGroups.find((g) => g.slug === activeCategory);
        const members = groupMemberSets.get(activeCategory);
        if (!group || !members) return [];
        const items = scopedProducts.filter((p) => members.has(p.id));
        return items.length > 0 ? [{ slug: group.slug, label: group.label, items }] : [];
      }

      const groups = new Map<string, { slug: string; label: string; items: NewArrivalsProductOption[] }>();
      for (const g of sectionGroups) {
        groups.set(g.slug, { slug: g.slug, label: g.label, items: [] });
      }
      for (const p of scopedProducts) {
        const firstGroup = sectionGroups.find((g) => groupMemberSets.get(g.slug)?.has(p.id));
        if (firstGroup) {
          groups.get(firstGroup.slug)!.items.push(p);
        }
      }
      return Array.from(groups.values()).filter((g) => g.items.length > 0);
    }

    if (activeCategory !== "all") {
      const items = scopedProducts.filter((p) => p.categories.includes(activeCategory));
      if (items.length === 0) return [];
      return [
        {
          slug: activeCategory,
          label: categoryLabelBySlug.get(activeCategory) ?? activeCategory,
          items,
        },
      ];
    }

    const groups = new Map<string, { slug: string; label: string; items: NewArrivalsProductOption[] }>();
    for (const c of categories) {
      groups.set(c.slug, { slug: c.slug, label: c.label, items: [] });
    }
    for (const p of scopedProducts) {
      const primarySlug = p.categories[0] ?? "uncategorized";
      if (!groups.has(primarySlug)) {
        groups.set(primarySlug, {
          slug: primarySlug,
          label:
            primarySlug === "uncategorized"
              ? "Other Products"
              : (categoryLabelBySlug.get(primarySlug) ?? primarySlug),
          items: [],
        });
      }
      groups.get(primarySlug)!.items.push(p);
    }
    return Array.from(groups.values()).filter((g) => g.items.length > 0);
  }, [useSectionGroups, sectionGroups, groupMemberSets, scopedProducts, activeCategory, categories, categoryLabelBySlug]);

  const addProduct = (id: string) => {
    if (selectedSet.has(id) || isFull) return;
    onChange({ productIds: [...section.productIds, id] });
  };

  const removeProduct = (id: string) => {
    onChange({ productIds: section.productIds.filter((x) => x !== id) });
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...section.productIds];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    onChange({ productIds: next });
  };

  return (
    <section className="adm-card" style={{ display: "grid", gap: "1rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: "0.75rem" }}>
        <div>
          <h2>{heading}</h2>
          <p className="adm-muted">{hint}</p>
        </div>
        <div className="adm-row">
          <span className={`adm-pill ${section.productIds.length === MAX_PRODUCTS ? "adm-pill--ok" : ""}`}>
            {section.productIds.length} / {MAX_PRODUCTS} selected
          </span>
          <label style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontWeight: 600, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={section.enabled}
              onChange={(e) => onChange({ enabled: e.target.checked })}
            />
            Show section
          </label>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
        <div className="adm-field">
          <label htmlFor={`na-${sectionKey}-title`}>Section Title</label>
          <input
            id={`na-${sectionKey}-title`}
            type="text"
            value={section.title}
            onChange={(e) => onChange({ title: e.target.value })}
          />
        </div>
        <div className="adm-field">
          <label htmlFor={`na-${sectionKey}-href`}>&ldquo;View All&rdquo; Link</label>
          <input
            id={`na-${sectionKey}-href`}
            type="text"
            value={section.viewMoreHref}
            onChange={(e) => onChange({ viewMoreHref: e.target.value })}
          />
        </div>
      </div>

      {/* Currently selected products */}
      <div
        style={{
          padding: "0.9rem",
          borderRadius: "10px",
          border: "1px solid var(--adm-border)",
          background: "var(--adm-bg)",
          display: "grid",
          gap: "0.65rem",
        }}
      >
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.9rem", color: "var(--adm-navy)" }}>
            Selected Products ({section.productIds.length}/{MAX_PRODUCTS})
          </strong>
          <div className="adm-row">
            {defaultIds.length > 0 && (
              <button
                type="button"
                className="adm-btn adm-btn--small adm-btn--ghost"
                onClick={() => onChange({ productIds: defaultIds.slice(0, MAX_PRODUCTS) })}
              >
                Auto-fill {Math.min(defaultIds.length, MAX_PRODUCTS)} from {section.title || sectionKey}
              </button>
            )}
            {section.productIds.length > 0 && (
              <button
                type="button"
                className="adm-btn adm-btn--small adm-btn--danger"
                onClick={() => onChange({ productIds: [] })}
              >
                Clear selection
              </button>
            )}
          </div>
        </div>

        {section.productIds.length === 0 ? (
          <p className="adm-muted" style={{ fontSize: "0.85rem" }}>
            No products manually selected yet — the website currently shows the first {MAX_PRODUCTS} products from the{" "}
            <strong>{sectionKey}</strong> collection automatically. Pick products below (or click Auto-fill) to customize.
          </p>
        ) : (
          <div style={{ display: "grid", gap: "0.45rem" }}>
            {section.productIds.map((id, idx) => {
              const p = productById.get(id);
              return (
                <div
                  key={id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.45rem 0.65rem",
                    borderRadius: "8px",
                    border: "1px solid var(--adm-border)",
                    background: "#fff",
                  }}
                >
                  <span style={{ width: "22px", fontWeight: 700, fontSize: "0.8rem", color: "var(--adm-muted)" }}>{idx + 1}.</span>
                  <div
                    style={{
                      width: "42px",
                      height: "42px",
                      borderRadius: "6px",
                      overflow: "hidden",
                      border: "1px solid var(--adm-border)",
                      background: "#f2efe9",
                      flexShrink: 0,
                    }}
                  >
                    {p?.image ? (
                      <img src={p.image} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    ) : null}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.875rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {p ? p.name : `Missing product (${id})`}
                    </div>
                    <div className="adm-muted" style={{ fontSize: "0.78rem" }}>
                      {p ? formatINR(p.priceINR) : "Removed from catalog — click Remove"}
                    </div>
                  </div>
                  <div className="adm-row" style={{ gap: "0.3rem", flexShrink: 0 }}>
                    <button
                      type="button"
                      className="adm-btn adm-btn--small adm-btn--ghost"
                      disabled={idx === 0}
                      onClick={() => move(idx, -1)}
                      aria-label={`Move ${p?.name ?? id} up`}
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--small adm-btn--ghost"
                      disabled={idx === section.productIds.length - 1}
                      onClick={() => move(idx, 1)}
                      aria-label={`Move ${p?.name ?? id} down`}
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--small adm-btn--danger"
                      onClick={() => removeProduct(id)}
                    >
                      Remove
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Search & add products grouped by sub-collection / category */}
      <div style={{ display: "grid", gap: "0.75rem" }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
          <strong style={{ fontSize: "0.95rem" }}>
            Add Products ({useSectionGroups && sectionKey === "international" ? "by International Sub-collection" : "by Category"})
          </strong>
          <div className="adm-row" style={{ gap: "0.4rem" }}>
            <button
              type="button"
              className={`adm-btn adm-btn--small ${scope === "matching" ? "adm-btn--primary" : "adm-btn--ghost"}`}
              onClick={() => {
                setScope("matching");
                setActiveCategory("all");
              }}
            >
              {sectionKey[0].toUpperCase() + sectionKey.slice(1)} collection
            </button>
            <button
              type="button"
              className={`adm-btn adm-btn--small ${scope === "all" ? "adm-btn--primary" : "adm-btn--ghost"}`}
              onClick={() => {
                setScope("all");
                setActiveCategory("all");
              }}
            >
              All products ({products.length})
            </button>
          </div>
        </div>

        <input
          type="search"
          placeholder="Search products by name, id, or category..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            width: "100%",
            padding: "0.55rem 0.75rem",
            borderRadius: "8px",
            border: "1px solid var(--adm-border-strong)",
            background: "#fff",
          }}
        />

        {/* Category filter chips */}
        {categoryChips.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            <button
              type="button"
              className={`adm-btn adm-btn--small ${activeCategory === "all" ? "adm-btn--primary" : "adm-btn--ghost"}`}
              onClick={() => setActiveCategory("all")}
            >
              {useSectionGroups && sectionKey === "international" ? "All sub-collections" : "All categories"} ({scopedProducts.length})
            </button>
            {categoryChips.map((chip) => (
              <button
                key={chip.slug}
                type="button"
                className={`adm-btn adm-btn--small ${activeCategory === chip.slug ? "adm-btn--primary" : "adm-btn--ghost"}`}
                onClick={() => setActiveCategory(chip.slug)}
              >
                {chip.label} ({chip.count})
              </button>
            ))}
          </div>
        )}

        {isFull && (
          <p className="adm-alert adm-alert--info" style={{ marginBottom: 0 }}>
            Maximum of {MAX_PRODUCTS} products reached for {section.title || sectionKey}. Remove one above to add another.
          </p>
        )}

        <div
          style={{
            border: "1px solid var(--adm-border)",
            borderRadius: "10px",
            background: "#fff",
            maxHeight: "640px",
            overflowY: "auto",
          }}
        >
          {groupedProducts.length === 0 ? (
            <p className="adm-muted" style={{ padding: "1.25rem", textAlign: "center" }}>
              No matching products found.
            </p>
          ) : (
            groupedProducts.map((group) => (
              <div key={group.slug}>
                <div
                  style={{
                    position: "sticky",
                    top: 0,
                    zIndex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "0.55rem 0.85rem",
                    background: "#f2efe9",
                    borderBottom: "1px solid var(--adm-border)",
                    borderTop: "1px solid var(--adm-border)",
                    fontWeight: 700,
                    fontSize: "0.82rem",
                    color: "var(--adm-navy)",
                    letterSpacing: "0.02em",
                    textTransform: "uppercase",
                  }}
                >
                  <span>{group.label}</span>
                  <span className="adm-pill" style={{ background: "#fff" }}>
                    {group.items.length} {group.items.length === 1 ? "product" : "products"}
                  </span>
                </div>

                {group.items.map((p) => {
                  const chosen = selectedSet.has(p.id);
                  return (
                    <div
                      key={`${group.slug}-${p.id}`}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.75rem",
                        padding: "0.55rem 0.85rem",
                        borderBottom: "1px solid var(--adm-border)",
                        background: chosen ? "var(--adm-ok-bg)" : "#fff",
                      }}
                    >
                      <div
                        style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "6px",
                          overflow: "hidden",
                          border: "1px solid var(--adm-border)",
                          background: "#f2efe9",
                          flexShrink: 0,
                        }}
                      >
                        {p.image ? <img src={p.image} alt={p.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.88rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {p.name}
                        </div>
                        <div className="adm-muted" style={{ fontSize: "0.76rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {formatINR(p.priceINR)}
                          {p.categories.length > 0
                            ? ` · ${p.categories.map((slug) => categoryLabelBySlug.get(slug) ?? slug).join(", ")}`
                            : ""}
                        </div>
                      </div>
                      {chosen ? (
                        <button type="button" className="adm-btn adm-btn--small adm-btn--ghost" onClick={() => removeProduct(p.id)}>
                          Selected ✓
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="adm-btn adm-btn--small adm-btn--primary"
                          disabled={isFull}
                          onClick={() => addProduct(p.id)}
                        >
                          + Add
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </section>
  );
}

export function NewArrivalsEditor({
  initial,
  status,
  products,
  categories,
  defaultIdsBySection,
  groupsBySection,
}: {
  initial: NewArrivalsPage;
  status: SectionStatus;
  products: NewArrivalsProductOption[];
  categories: NewArrivalsCategoryOption[];
  defaultIdsBySection: Record<SectionKey, string[]>;
  groupsBySection: Record<SectionKey, NewArrivalsGroupOption[]>;
}) {
  const router = useRouter();
  const [data, setData] = useState<NewArrivalsPage>(initial);
  const [saved, setSaved] = useState<NewArrivalsPage>(initial);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(data) !== JSON.stringify(saved);

  const productById = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const updateSection = (key: SectionKey, patch: Partial<NewArrivalsPage[SectionKey]>) =>
    setData((d) => ({ ...d, [key]: { ...d[key], ...patch } }));

  const save = () =>
    startTransition(async () => {
      const result = await saveSectionAction("newArrivalsPage", data);
      if (result.ok) {
        setSaved(data);
        setMessage({ kind: "ok", text: "Saved. The New Arrivals page now shows your selected products." });
        router.refresh();
      } else {
        setMessage({ kind: "error", text: result.message });
      }
    });

  const reset = () => {
    if (!confirm("Reset the New Arrivals page to default settings? Your selections will be removed.")) return;
    startTransition(async () => {
      const result = await resetSectionAction("newArrivalsPage");
      if (result.ok) {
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
          <h1>New Arrivals Page Editor</h1>
          <p className="adm-muted">
            Select up to 10 products for International, Living and Bedroom on <code>/new-arrivals</code>.
            {" · "}
            {status
              ? `Edited ${new Date(status.updatedAt).toLocaleString("en-IN")}${status.updatedBy ? ` by ${status.updatedBy}` : ""}`
              : "Showing default collections"}
          </p>
        </div>
        <span className="adm-row">
          <a href="/new-arrivals" target="_blank" rel="noreferrer" className="adm-btn adm-btn--ghost">
            View New Arrivals ↗
          </a>
          {status && (
            <button type="button" className="adm-btn adm-btn--ghost" disabled={pending} onClick={reset}>
              Reset to original
            </button>
          )}
          <button type="button" className="adm-btn adm-btn--ghost" disabled={!dirty || pending} onClick={() => setData(saved)}>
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

      <div style={{ display: "grid", gap: "1.25rem" }}>
        <section className="adm-card" style={{ display: "grid", gap: "1rem" }}>
          <div>
            <h2>Page Banner</h2>
            <p className="adm-muted">Top banner image and title for the New Arrivals page.</p>
          </div>
          <div className="adm-field">
            <label htmlFor="na-page-title">Page Title</label>
            <input
              id="na-page-title"
              type="text"
              value={data.title}
              onChange={(e) => setData((d) => ({ ...d, title: e.target.value }))}
            />
          </div>
          <BannerBox src={data.heroImage} onPick={(url) => setData((d) => ({ ...d, heroImage: url }))} />
        </section>

        {SECTION_META.map(({ key, heading, hint }) => (
          <SectionProductManager
            key={key}
            sectionKey={key}
            heading={heading}
            hint={hint}
            section={data[key]}
            products={products}
            categories={categories}
            sectionGroups={groupsBySection[key]}
            productById={productById}
            defaultIds={defaultIdsBySection[key]}
            onChange={(patch) => updateSection(key, patch)}
          />
        ))}
      </div>
    </div>
  );
}
