"use client";

/* eslint-disable @next/next/no-img-element -- thumbnails of arbitrary URLs */

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  deleteCategoryAction,
  deleteCollectionAction,
  deleteProductAction,
  importCatalogAction,
  setHomepageSectionManualAction,
  toggleHomepageSectionAction,
} from "@/app/admin/actions";

export type HomepageSectionMeta = {
  slug: string;
  label: string;
  source: "manual" | "newest" | "bestsellers" | "lowest-price";
  limit: number;
  pinnedIds: string[];
  activeIds: string[];
};

const HOMEPAGE_TAG_STYLES: Record<string, { bg: string; fg: string; border: string }> = {
  "new-designs": { bg: "#102d40", fg: "#ffffff", border: "#102d40" },
  "best-sellers": { bg: "#9e151b", fg: "#ffffff", border: "#9e151b" },
  "online-exclusive": { bg: "#8a6d2c", fg: "#ffffff", border: "#8a6d2c" },
};

const SOURCE_LABELS: Record<HomepageSectionMeta["source"], string> = {
  manual: "Manual selection",
  newest: "Automatic (newest first)",
  bestsellers: "Automatic (most reviewed first)",
  "lowest-price": "Automatic (lowest price first)",
};

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export type ProductRowView = {
  id: string;
  name: string;
  image: string;
  type: string;
  categories: string[];
  priceINR: number;
  compareAtPriceINR: number;
  priceOnEnquiry: boolean;
  inStock: boolean;
  featured: boolean;
};

export type CategoryRowView = {
  slug: string;
  label: string;
  image: string;
  room: string;
  href: string;
  position: number;
  productCount: number;
};

export type CollectionRowView = {
  slug: string;
  title: string;
  image: string;
  href: string;
  /** What the page shows, e.g. "12 product(s), chosen". */
  summary: string;
  /** Other places on the site that show it. */
  usedOn: string[];
  position: number;
};

/** Shown while the site still uses the catalog built into the code. */
export function ImportNotice() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="adm-alert adm-alert--info adm-import">
      <p>
        <strong>The website is showing its built-in products and categories.</strong> They are copied into the database
        the first time you save, add or delete one, so nothing disappears. You can also copy them now.
      </p>
      <button
        type="button"
        className="adm-btn adm-btn--small"
        disabled={pending}
        onClick={() =>
          startTransition(async () => {
            const result = await importCatalogAction();
            if (result.ok) router.refresh();
            else setError(result.message);
          })
        }
      >
        {pending ? "Copying…" : "Copy into database"}
      </button>
      {error && <p className="adm-alert adm-alert--error">{error}</p>}
    </div>
  );
}

function useDelete(action: (key: string) => ReturnType<typeof deleteProductAction>) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const remove = (key: string, confirmText: string) => {
    if (!confirm(confirmText)) return;
    startTransition(async () => {
      const result = await action(key);
      if (result.ok) router.refresh();
      else setError(result.message);
    });
  };
  return { pending, error, remove };
}

export function ProductsTable({
  rows,
  categoryLabels,
  homepageSections = [],
}: {
  rows: ProductRowView[];
  categoryLabels: Record<string, string>;
  homepageSections?: HomepageSectionMeta[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [homepageFilter, setHomepageFilter] = useState("");
  const [sections, setSections] = useState<HomepageSectionMeta[]>(homepageSections);
  const [hpError, setHpError] = useState<string | null>(null);
  const [hpPending, startHpTransition] = useTransition();
  const { pending, error, remove } = useDelete(deleteProductAction);

  const sectionBySlug = useMemo(() => new Map(sections.map((s) => [s.slug, s])), [sections]);
  const selectedSection = homepageFilter ? sectionBySlug.get(homepageFilter) : undefined;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filterSet = selectedSection ? new Set(selectedSection.activeIds) : null;
    const pinnedSet = selectedSection ? new Set(selectedSection.pinnedIds) : null;
    const list = rows.filter(
      (r) =>
        (!category || r.categories.includes(category)) &&
        (!filterSet || filterSet.has(r.id)) &&
        (!q || r.name.toLowerCase().includes(q) || r.id.includes(q)),
    );
    // When filtered to a homepage section, put pinned/manual items first in their saved order
    if (selectedSection && pinnedSet) {
      const order = new Map(selectedSection.pinnedIds.map((id, i) => [id, i]));
      return [...list].sort((a, b) => {
        const ao = order.has(a.id) ? order.get(a.id)! : Number.MAX_SAFE_INTEGER;
        const bo = order.has(b.id) ? order.get(b.id)! : Number.MAX_SAFE_INTEGER;
        return ao - bo;
      });
    }
    return list;
  }, [rows, query, category, selectedSection]);

  const toggleHomepage = (slug: string, productId: string, currentlyPinned: boolean) => {
    setHpError(null);
    const nextEnabled = !currentlyPinned;
    startHpTransition(async () => {
      const res = await toggleHomepageSectionAction(slug, productId, nextEnabled);
      if (!res.ok) {
        setHpError(res.message);
        return;
      }
      const nextPinned = res.data?.productIds ?? [];
      setSections((prev) =>
        prev.map((s) => {
          if (s.slug !== slug) return s;
          const nextActive =
            s.source === "manual"
              ? nextPinned
              : nextEnabled
                ? [...new Set([...nextPinned, ...s.activeIds])]
                : s.activeIds.filter((id) => id !== productId || nextPinned.includes(id));
          return { ...s, pinnedIds: nextPinned, activeIds: nextActive };
        }),
      );
      router.refresh();
    });
  };

  const switchToManual = (sec: HomepageSectionMeta) => {
    const seed = sec.pinnedIds.length > 0 ? sec.pinnedIds : sec.activeIds;
    if (
      !confirm(
        `Switch “${sec.label}” to manual selection with ${seed.length} product(s)? After this, ONLY the products tagged for ${sec.label} will appear in that homepage row.`,
      )
    ) {
      return;
    }
    setHpError(null);
    startHpTransition(async () => {
      const res = await setHomepageSectionManualAction(sec.slug, seed);
      if (!res.ok) {
        setHpError(res.message);
        return;
      }
      setSections((prev) =>
        prev.map((s) => (s.slug === sec.slug ? { ...s, source: "manual", limit: 0, pinnedIds: seed, activeIds: seed } : s)),
      );
      router.refresh();
    });
  };

  return (
    <>
      {(error || hpError) && <p className="adm-alert adm-alert--error">{error || hpError}</p>}
      <div className="adm-toolbar">
        <input type="text" placeholder="Search products…" aria-label="Search products" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Filter by category" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>
          {Object.entries(categoryLabels).map(([slug, label]) => (
            <option key={slug} value={slug}>
              {label}
            </option>
          ))}
        </select>
        {sections.length > 0 && (
          <select aria-label="Filter by homepage section" value={homepageFilter} onChange={(e) => setHomepageFilter(e.target.value)}>
            <option value="">All homepage rows</option>
            {sections.map((s) => (
              <option key={s.slug} value={s.slug}>
                {s.label} ({s.activeIds.length})
              </option>
            ))}
          </select>
        )}
        <span className="adm-muted">
          {shown.length} of {rows.length}
        </span>
      </div>

      {selectedSection && (
        <div
          className="adm-card"
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
            marginBottom: "1rem",
            padding: "0.75rem 1rem",
            background: "var(--adm-info-bg)",
          }}
        >
          <div style={{ display: "grid", gap: "0.15rem" }}>
            <strong>
              {selectedSection.label} — {SOURCE_LABELS[selectedSection.source]}
            </strong>
            <small className="adm-muted">
              {selectedSection.source === "manual"
                ? `Showing your ${selectedSection.pinnedIds.length} tagged product(s) on the homepage. Click tags below to add or remove.`
                : selectedSection.limit > 0
                  ? `Showing ${selectedSection.pinnedIds.length} pinned + top ${selectedSection.limit} automatically. Click a tag to pin, or switch to manual to show only your picks.`
                  : `Showing ${selectedSection.pinnedIds.length} pinned first, followed by automatic order (highlighting the top ${selectedSection.activeIds.length} currently shown).`}
            </small>
          </div>
          <span className="adm-row">
            {selectedSection.source !== "manual" && (
              <button
                type="button"
                className="adm-btn adm-btn--small adm-btn--primary"
                disabled={hpPending}
                onClick={() => switchToManual(selectedSection)}
              >
                Manage manually
              </button>
            )}
            <Link href={`/admin/collections/${selectedSection.slug}`} className="adm-btn adm-btn--small">
              Reorder &amp; settings →
            </Link>
            <button type="button" className="adm-btn adm-btn--small adm-btn--ghost" onClick={() => setHomepageFilter("")}>
              Show all
            </button>
          </span>
        </div>
      )}

      {shown.length === 0 ? (
        <p className="adm-muted">No products match.</p>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th aria-label="Photo" />
                <th>Product</th>
                <th>Categories</th>
                {sections.length > 0 && <th>Homepage</th>}
                <th>Price</th>
                <th>Status</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td>
                    <img src={r.image} alt="" className="adm-thumb" />
                  </td>
                  <td>
                    <Link href={`/admin/products/${r.id}`}>
                      <strong>{r.name}</strong>
                    </Link>
                    <br />
                    <small className="adm-muted">/product/{r.id}</small>
                  </td>
                  <td className="adm-wrap">
                    {r.categories.length ? r.categories.map((c) => categoryLabels[c] ?? c).join(", ") : <span className="adm-muted">None</span>}
                  </td>
                  {sections.length > 0 && (
                    <td className="adm-wrap">
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", minWidth: "170px" }}>
                        {sections.map((s) => {
                          const isPinned = s.pinnedIds.includes(r.id);
                          const isAutoActive = !isPinned && s.activeIds.includes(r.id);
                          const style = HOMEPAGE_TAG_STYLES[s.slug] ?? { bg: "#102d40", fg: "#fff", border: "#102d40" };
                          return (
                            <button
                              key={s.slug}
                              type="button"
                              disabled={hpPending}
                              onClick={() => toggleHomepage(s.slug, r.id, isPinned)}
                              title={
                                isPinned
                                  ? `Pinned in ${s.label} — click to remove`
                                  : isAutoActive
                                    ? `Currently shown automatically in ${s.label} — click to pin`
                                    : `Add to ${s.label} on homepage`
                              }
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.2rem",
                                padding: "0.18rem 0.5rem",
                                borderRadius: "999px",
                                fontSize: "0.7rem",
                                fontWeight: 600,
                                cursor: "pointer",
                                whiteSpace: "nowrap",
                                border: isPinned
                                  ? `1px solid ${style.border}`
                                  : isAutoActive
                                    ? `1px dashed ${style.border}`
                                    : "1px solid var(--adm-border-strong)",
                                background: isPinned ? style.bg : isAutoActive ? "#f5f4f0" : "#ffffff",
                                color: isPinned ? style.fg : isAutoActive ? style.border : "var(--adm-muted)",
                              }}
                            >
                              {isPinned ? "✓ " : isAutoActive ? "• " : "+ "}
                              {s.label}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  )}
                  <td>
                    {r.priceOnEnquiry ? (
                      <span className="adm-muted">On enquiry</span>
                    ) : (
                      <>
                        {inr.format(r.priceINR)}
                        {r.compareAtPriceINR > r.priceINR && r.priceINR > 0 && (
                          <>
                            <br />
                            <small className="adm-muted">
                              <s>{inr.format(r.compareAtPriceINR)}</s>{" "}
                              <span className="adm-pill adm-pill--ok">
                                {Math.round(((r.compareAtPriceINR - r.priceINR) / r.compareAtPriceINR) * 100)}% off
                              </span>
                            </small>
                          </>
                        )}
                      </>
                    )}
                  </td>
                  <td>
                    <span className="adm-row">
                      {r.inStock ? <span className="adm-pill adm-pill--ok">In stock</span> : <span className="adm-pill adm-pill--muted">Out of stock</span>}
                      {r.featured && <span className="adm-pill">Featured</span>}
                    </span>
                  </td>
                  <td>
                    <span className="adm-row">
                      <Link href={`/admin/products/${r.id}`} className="adm-btn adm-btn--small">
                        Edit
                      </Link>
                      <button
                        type="button"
                        className="adm-btn adm-btn--small adm-btn--danger"
                        disabled={pending}
                        onClick={() => remove(r.id, `Delete “${r.name}”? This can't be undone.`)}
                      >
                        Delete
                      </button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export function CategoriesTable({ rows, roomLabels }: { rows: CategoryRowView[]; roomLabels: Record<string, string> }) {
  const { pending, error, remove } = useDelete(deleteCategoryAction);

  return (
    <>
      {error && <p className="adm-alert adm-alert--error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th aria-label="Photo" />
              <th>Category</th>
              <th>Menu group</th>
              <th>Products</th>
              <th>Order</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug}>
                <td>
                  <img src={r.image} alt="" className="adm-thumb" />
                </td>
                <td>
                  <Link href={`/admin/categories/${r.slug}`}>
                    <strong>{r.label}</strong>
                  </Link>
                  <br />
                  <small className="adm-muted">{r.href}</small>
                </td>
                <td>{roomLabels[r.room] ?? r.room}</td>
                <td>{r.productCount}</td>
                <td>{r.position}</td>
                <td>
                  <span className="adm-row">
                    <Link href={`/admin/categories/${r.slug}`} className="adm-btn adm-btn--small">
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="adm-btn adm-btn--small adm-btn--danger"
                      disabled={pending}
                      onClick={() =>
                        remove(
                          r.slug,
                          `Delete the category “${r.label}”?${r.productCount ? ` Its ${r.productCount} product(s) stay on the website, just no longer listed under it.` : ""}`,
                        )
                      }
                    >
                      Delete
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export function CollectionsTable({ rows }: { rows: CollectionRowView[] }) {
  const { pending, error, remove } = useDelete(deleteCollectionAction);

  return (
    <>
      {error && <p className="adm-alert adm-alert--error">{error}</p>}
      <div className="adm-table-wrap">
        <table className="adm-table">
          <thead>
            <tr>
              <th aria-label="Photo" />
              <th>Collection</th>
              <th>Shows</th>
              <th>Also appears on</th>
              <th>Order</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug}>
                <td>
                  <img src={r.image} alt="" className="adm-thumb" />
                </td>
                <td>
                  <Link href={`/admin/collections/${r.slug}`}>
                    <strong>{r.title}</strong>
                  </Link>
                  <br />
                  <small className="adm-muted">{r.href}</small>
                </td>
                <td className="adm-wrap">{r.summary}</td>
                <td className="adm-wrap">
                  {r.usedOn.length ? (
                    <span className="adm-row">
                      {r.usedOn.map((u) => (
                        <span key={u} className="adm-pill">
                          {u}
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="adm-muted">Only its own page</span>
                  )}
                </td>
                <td>{r.position}</td>
                <td>
                  <span className="adm-row">
                    <a href={r.href} target="_blank" rel="noreferrer" className="adm-btn adm-btn--small adm-btn--ghost">
                      View ↗
                    </a>
                    <Link href={`/admin/collections/${r.slug}`} className="adm-btn adm-btn--small">
                      Edit
                    </Link>
                    <button
                      type="button"
                      className="adm-btn adm-btn--small adm-btn--danger"
                      disabled={pending}
                      onClick={() =>
                        remove(
                          r.slug,
                          `Delete the collection “${r.title}”? Its page ${r.href} will stop working${r.usedOn.length ? ` and it will disappear from: ${r.usedOn.join(", ")}` : ""}. The products stay.`,
                        )
                      }
                    >
                      Delete
                    </button>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
