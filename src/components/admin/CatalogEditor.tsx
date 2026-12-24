"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { z } from "zod";

import {
  deleteCategoryAction,
  deleteCollectionAction,
  deleteProductAction,
  saveCategoryAction,
  saveCollectionAction,
  saveProductAction,
  type ActionResult,
} from "@/app/admin/actions";
import { SchemaForm } from "@/components/admin/SchemaForm";
import { ROOMS } from "@/data/categories";
import {
  categorySchema,
  collectionHref,
  collectionSchema,
  productSchema,
  type CategoryInput,
  type CollectionInput,
  type ProductInput,
} from "@/lib/catalog/schema";
import type { FieldMeta } from "@/lib/site-content/schema";
import type { Product } from "@/types";

type Option = NonNullable<FieldMeta["options"]>[number];

type Props =
  | {
      kind: "product";
      /** null while creating a new product. */
      originalKey: string | null;
      initial: ProductInput;
      categoryOptions: { value: string; label: string }[];
      homepageOptions?: { slug: string; label: string }[];
      initialHomepageSlugs?: string[];
      updatedAt?: string;
      /** Where "View on site" opens (defaults to the record's own page). */
      viewHref?: string;
    }
  | {
      kind: "category";
      originalKey: string | null;
      initial: CategoryInput;
      productCount: number;
      products?: Product[];
      productOptions?: Option[];
      initialProductIds?: string[];
      updatedAt?: string;
      /** Where "View on site" opens (defaults to the record's own page). */
      viewHref?: string;
    }
  | {
      kind: "collection";
      originalKey: string | null;
      initial: CollectionInput;
      productOptions: Option[];
      collectionOptions: Option[];
      /** Parent "rows of other collections" pages (e.g. International) that this collection can be shown inside. */
      parentOptions?: { slug: string; title: string; href: string }[];
      initialParentSlugs?: string[];
      /** Places on the site that show this collection (warned about before deleting). */
      usedOn?: string[];
      updatedAt?: string;
      viewHref?: string;
    };

const TEXT = {
  product: { list: "/admin/products", back: "← Products", noun: "product", view: (k: string) => `/product/${k}` },
  category: { list: "/admin/categories", back: "← Categories", noun: "category", view: (k: string) => `/category/${k}` },
  collection: { list: "/admin/collections", back: "← Collections", noun: "collection", view: collectionHref },
} as const;

/**
 * The form in folding sections, most-used first, so the everyday edits (name,
 * price, photo, categories, stock) aren't buried among the rarely-touched ones.
 * Every schema field must appear in exactly one section.
 */
type Section = {
  title: string;
  hint: string;
  keys: string[];
  open?: boolean;
  /** Only shown for collections with this page layout. */
  layout?: CollectionInput["layout"];
};

const SECTIONS: Record<Props["kind"], Section[]> = {
  product: [
    {
      title: "Basic details",
      hint: "Name, price, main photo and where it’s listed",
      keys: ["id", "name", "subtitle", "priceINR", "compareAtPriceINR", "priceOnEnquiry", "primaryImage", "categories", "inStock"],
      open: true,
    },
    { title: "More photos", hint: "Second photo and gallery", keys: ["hoverImage", "galleryImages"] },
    {
      title: "Description & specifications",
      hint: "Description, key features, size, materials, warranty",
      keys: ["description", "details", "dimensions", "materials", "warranty", "availability"],
    },
    {
      title: "Finishes & options",
      hint: "Finishes, colours, sizes and budget choices customers pick from",
      keys: ["finishes", "colors", "configurations", "budgetRanges"],
    },
    {
      title: "Labels & extra settings",
      hint: "Product type, featured, tag, badge, rating and information panels",
      keys: ["category", "featured", "tag", "badge", "designer", "year", "rating", "reviewCount", "expandableSections"],
    },
  ],
  category: [
    { title: "1. Basic details", hint: "Name, which top-menu dropdown it goes under, and photo", keys: ["label", "room", "image"], open: true },
    { title: "Page & menu settings (optional)", hint: "Web address, introduction text and order", keys: ["slug", "description", "position"], open: false },
  ],
  collection: [
    {
      title: "1. Basic details",
      hint: "Name, banner photo and short introduction",
      keys: ["title", "heroImage", "intro"],
      open: true,
    },
    {
      title: "2. Products",
      hint: "Click the box below to pick products in the order you want",
      keys: ["source", "productIds"],
      open: true,
      layout: "products",
    },
    {
      title: "2. Rows",
      hint: "The collections shown on this page, one sliding row each",
      keys: ["childSlugs"],
      open: true,
      layout: "collections",
    },
    {
      title: "2. Rows",
      hint: "Every category in the chosen menu group becomes a row (add categories under Categories)",
      keys: ["room"],
      open: true,
      layout: "room",
    },
    {
      title: "Flag, menu & order (optional)",
      hint: "Small flag icon, short menu name, caption and list order",
      keys: ["icon", "menuLabel", "tagline", "position"],
      open: false,
    },
    {
      title: "Advanced page settings (optional)",
      hint: "Web address, layout type, max product limit and count display",
      keys: ["slug", "layout", "limit", "showCount"],
      open: false,
    },
  ],
};

let justSavedKey: string | null = null;

/** Create / edit / delete form for one product or category. */
export function CatalogEditor(props: Props) {
  const { kind, originalKey, initial, updatedAt } = props;
  const text = TEXT[kind];
  const isNew = originalKey === null;
  const router = useRouter();

  const [value, setValue] = useState<unknown>(initial);
  const [saved, setSaved] = useState<unknown>(initial);
  const startParents = kind === "collection" ? (props.initialParentSlugs ?? []) : [];
  const [parentSlugs, setParentSlugs] = useState<string[]>(startParents);
  const [savedParents, setSavedParents] = useState<string[]>(startParents);
  const startCategoryProducts = kind === "category" ? (props.initialProductIds ?? []) : [];
  const [categoryProductIds, setCategoryProductIds] = useState<string[]>(startCategoryProducts);
  const [savedCategoryProductIds, setSavedCategoryProductIds] = useState<string[]>(startCategoryProducts);
  const startHomepage = kind === "product" ? (props.initialHomepageSlugs ?? []) : [];
  const [homepageSlugs, setHomepageSlugs] = useState<string[]>(startHomepage);
  const [savedHomepageSlugs, setSavedHomepageSlugs] = useState<string[]>(startHomepage);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(() =>
    originalKey && justSavedKey === originalKey
      ? { kind: "ok", text: "Saved. The website now shows this version." }
      : null,
  );
  const [pending, startTransition] = useTransition();
  const parentsDirty =
    kind === "collection" &&
    JSON.stringify([...parentSlugs].sort()) !== JSON.stringify([...savedParents].sort());
  const categoryProductsDirty =
    kind === "category" &&
    JSON.stringify([...categoryProductIds].sort()) !== JSON.stringify([...savedCategoryProductIds].sort());
  const homepageDirty =
    kind === "product" &&
    JSON.stringify([...homepageSlugs].sort()) !== JSON.stringify([...savedHomepageSlugs].sort());
  const dirty = JSON.stringify(value) !== JSON.stringify(saved) || parentsDirty || categoryProductsDirty || homepageDirty;

  useEffect(() => {
    setValue(initial);
    setSaved(initial);
    const nextParents = kind === "collection" ? (props.initialParentSlugs ?? []) : [];
    setParentSlugs(nextParents);
    setSavedParents(nextParents);
    const nextCategoryProducts = kind === "category" ? (props.initialProductIds ?? []) : [];
    setCategoryProductIds(nextCategoryProducts);
    setSavedCategoryProductIds(nextCategoryProducts);
    const nextHomepage = kind === "product" ? (props.initialHomepageSlugs ?? []) : [];
    setHomepageSlugs(nextHomepage);
    setSavedHomepageSlugs(nextHomepage);
    if (originalKey && justSavedKey === originalKey) {
      setMessage({ kind: "ok", text: "Saved. The website now shows this version." });
      const timer = setTimeout(() => {
        if (justSavedKey === originalKey) justSavedKey = null;
      }, 1000);
      return () => clearTimeout(timer);
    }
    setMessage(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, originalKey]);

  const homepageKey = kind === "product" ? JSON.stringify([...(props.initialHomepageSlugs ?? [])].sort()) : "";
  const parentsKey = kind === "collection" ? JSON.stringify([...(props.initialParentSlugs ?? [])].sort()) : "";
  const categoryProductsKey = kind === "category" ? JSON.stringify([...(props.initialProductIds ?? [])].sort()) : "";

  useEffect(() => {
    if (kind === "product" && !homepageDirty) {
      const next = props.initialHomepageSlugs ?? [];
      setHomepageSlugs(next);
      setSavedHomepageSlugs(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [homepageKey]);

  useEffect(() => {
    if (kind === "collection" && !parentsDirty) {
      const next = props.initialParentSlugs ?? [];
      setParentSlugs(next);
      setSavedParents(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parentsKey]);

  useEffect(() => {
    if (kind === "category" && !categoryProductsDirty) {
      const next = props.initialProductIds ?? [];
      setCategoryProductIds(next);
      setSavedCategoryProductIds(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryProductsKey]);

  const categoryOptions = kind === "product" ? props.categoryOptions : null;
  const productOptions = kind === "collection" ? props.productOptions : null;
  const collectionOptions = kind === "collection" ? props.collectionOptions : null;
  const schema = useMemo(() => {
    if (kind === "category") return isNew ? categorySchema : categorySchema.omit({ slug: true });
    if (kind === "collection") {
      const withOptions = collectionSchema.extend({
        productIds: collectionSchema.shape.productIds.meta({ ...collectionSchema.shape.productIds.meta(), options: productOptions ?? [] }),
        childSlugs: collectionSchema.shape.childSlugs.meta({
          ...collectionSchema.shape.childSlugs.meta(),
          // A collection can't be a row on its own page.
          options: (collectionOptions ?? []).filter((o) => o.value !== originalKey),
        }),
      });
      return isNew ? withOptions : withOptions.omit({ slug: true });
    }
    const meta = productSchema.shape.categories.meta() ?? {};
    const withOptions = productSchema.extend({
      categories: z.array(z.string()).max(50).meta({ ...meta, options: categoryOptions ?? [] }),
    });
    // The web address is the product's link, so it is only set when creating.
    return isNew ? withOptions : withOptions.omit({ id: true });
  }, [kind, isNew, categoryOptions, productOptions, collectionOptions, originalKey]);

  // One sub-schema per section; each SchemaForm edits the same value, only its own fields.
  const layout = kind === "collection" ? (value as CollectionInput).layout : undefined;
  const sections = useMemo(() => {
    const shape = (schema as unknown as z.ZodObject<z.ZodRawShape>).shape;
    return SECTIONS[kind]
      .filter((s) => !s.layout || s.layout === layout)
      .map((s) => {
        const keys = s.keys.filter((k) => k in shape);
        const mask = Object.fromEntries(keys.map((k) => [k, true as const]));
        return { ...s, schema: (schema as unknown as z.ZodObject<z.ZodRawShape>).pick(mask) };
      })
      .filter((s) => Object.keys(s.schema.shape).length > 0);
  }, [kind, schema, layout]);

  const categoryPickerSchema = useMemo(() => {
    if (kind !== "category" || !props.productOptions) return null;
    return z.object({
      productIds: z
        .array(z.string())
        .max(500)
        .meta({
          label: "Products in this category",
          help: "Click the box below to pick products to show in this category (no need to edit each product one by one).",
          widget: "picker",
          options: props.productOptions,
        }),
    });
  }, [kind, props]);

  const current = value as Record<string, unknown>;
  const name = String((kind === "product" ? current.name : kind === "collection" ? current.title : current.label) || "");
  const title = isNew ? `New ${text.noun}` : name || originalKey;

  const save = () =>
    startTransition(async () => {
      const result: ActionResult<{ id?: string; slug?: string }> =
        kind === "product"
          ? await saveProductAction(originalKey, value, props.homepageOptions ? homepageSlugs : undefined)
          : kind === "collection"
            ? await saveCollectionAction(originalKey, value, props.parentOptions ? parentSlugs : undefined)
            : await saveCategoryAction(originalKey, value, props.productOptions ? categoryProductIds : undefined);
      if (!result.ok) {
        setMessage({ kind: "error", text: result.message });
        return;
      }
      if (isNew) {
        router.replace(text.list);
        router.refresh();
        return;
      }
      setSaved(value);
      setSavedParents(parentSlugs);
      setSavedCategoryProductIds(categoryProductIds);
      setSavedHomepageSlugs(homepageSlugs);
      setMessage({ kind: "ok", text: "Saved. The website now shows this version." });
      router.refresh();
    });

  const remove = () => {
    const warning =
      kind === "category" && props.productCount > 0
        ? ` It will be removed from the ${props.productCount} product(s) listed in it; the products stay.`
        : kind === "collection"
          ? ` Its page will stop working${props.usedOn?.length ? ` and it will disappear from: ${props.usedOn.join(", ")}` : ""}. The products stay.`
          : "";
    if (!confirm(`Delete “${name || originalKey}”? This can't be undone.${warning}`)) return;
    startTransition(async () => {
      const result =
        kind === "product"
          ? await deleteProductAction(originalKey)
          : kind === "collection"
            ? await deleteCollectionAction(originalKey)
            : await deleteCategoryAction(originalKey);
      if (result.ok) router.push(text.list);
      else setMessage({ kind: "error", text: result.message });
    });
  };

  return (
    <div className="adm-editor">
      <header className="adm-page-head adm-sticky">
        <div>
          <Link href={text.list} className="adm-back">
            {text.back}
          </Link>
          <h1>{title}</h1>
          <p className="adm-muted">
            {isNew
              ? `Fill in the details and press “Save & publish” to add this ${text.noun} to the website.`
              : updatedAt
                ? `Last saved ${new Date(updatedAt).toLocaleString("en-IN")}`
                : "Built-in, not edited yet"}
          </p>
        </div>
        <span className="adm-row">
          {!isNew && (
            <a href={props.viewHref ?? text.view(originalKey)} target="_blank" rel="noreferrer" className="adm-btn adm-btn--ghost">
              View on site ↗
            </a>
          )}
          {!isNew && (
            <button type="button" className="adm-btn adm-btn--danger" disabled={pending} onClick={remove}>
              Delete
            </button>
          )}
          <button
            type="button"
            className="adm-btn adm-btn--ghost"
            disabled={!dirty || pending}
            onClick={() => {
              setValue(saved);
              setParentSlugs(savedParents);
              setCategoryProductIds(savedCategoryProductIds);
              setHomepageSlugs(savedHomepageSlugs);
            }}
          >
            Discard
          </button>
          <button type="button" className="adm-btn adm-btn--primary" disabled={(!dirty && !isNew) || pending} onClick={save}>
            {pending ? "Saving…" : "Save & publish"}
          </button>
        </span>
      </header>

      {message && (
        <p className={`adm-alert adm-alert--${message.kind === "ok" ? "ok" : "error"}`} role="status">
          {message.text}
        </p>
      )}

      {kind === "collection" && (props.parentOptions?.length ?? 0) > 0 && layout !== "collections" && (
        <div
          className="adm-card"
          style={{ display: "grid", gap: "0.75rem", marginBottom: "1rem" }}
        >
          <div>
            <strong>Where does this show?</strong>
            <p className="adm-muted" style={{ fontSize: "0.84rem", marginTop: "0.15rem" }}>
              Tick a parent page below and click <strong>Save &amp; publish</strong> — no need to edit the parent page separately.
            </p>
          </div>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {props.parentOptions!.map((parent) => {
              const checked = parentSlugs.includes(parent.slug);
              return (
                <label
                  key={parent.slug}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.6rem",
                    padding: "0.55rem 0.75rem",
                    borderRadius: "8px",
                    border: "1px solid var(--adm-border)",
                    background: checked ? "var(--adm-ok-bg)" : "#fff",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setParentSlugs((prev) =>
                        e.target.checked
                          ? [...new Set([...prev, parent.slug])]
                          : prev.filter((s) => s !== parent.slug),
                      )
                    }
                  />
                  <span>
                    <strong>Show under {parent.title}</strong>{" "}
                    <small className="adm-muted">({parent.href} row + top menu dropdown)</small>
                  </span>
                </label>
              );
            })}
          </div>
          {parentSlugs.length > 0 &&
            layout === "products" &&
            (value as CollectionInput).source === "manual" &&
            (value as CollectionInput).productIds.length === 0 && (
              <p className="adm-alert adm-alert--info" style={{ marginBottom: 0 }}>
                Add at least <strong>1 product</strong> below so this appears as a row on the website (empty collections stay hidden on the page, even though they show in the dropdown).
              </p>
            )}
        </div>
      )}

      {kind === "product" && (props.homepageOptions?.length ?? 0) > 0 && (
        <div className="adm-card" style={{ display: "grid", gap: "0.65rem", marginBottom: "1rem" }}>
          <div>
            <strong>Show on homepage sections</strong>
            <p className="adm-muted" style={{ fontSize: "0.82rem", marginTop: "0.15rem" }}>
              Tick which homepage rows this product appears in, then click <strong>Save &amp; publish</strong>.
            </p>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
            {props.homepageOptions!.map((opt) => {
              const checked = homepageSlugs.includes(opt.slug);
              return (
                <label
                  key={opt.slug}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "0.5rem",
                    padding: "0.45rem 0.85rem",
                    borderRadius: "999px",
                    border: checked ? "1px solid var(--adm-navy)" : "1px solid var(--adm-border-strong)",
                    background: checked ? "var(--adm-ok-bg)" : "#fff",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) =>
                      setHomepageSlugs((prev) =>
                        e.target.checked ? [...new Set([...prev, opt.slug])] : prev.filter((s) => s !== opt.slug),
                      )
                    }
                  />
                  {opt.label}
                </label>
              );
            })}
          </div>
        </div>
      )}

      {kind === "category" && (
        <div
          className="adm-card"
          style={{ display: "grid", gap: "0.35rem", marginBottom: "1rem", background: "var(--adm-info-bg)" }}
        >
          <strong>
            Top menu placement:{" "}
            {ROOMS.find((r) => r.key === (value as CategoryInput).room)?.label ?? String((value as CategoryInput).room)}{" "}
            ▾ → {String((value as CategoryInput).label || "New category")}
          </strong>
          <small className="adm-muted">
            Changing <strong>Top menu dropdown</strong> moves this category under that menu item. When a menu item has 2 or more categories, it automatically opens as a dropdown in the header.
          </small>
          {categoryProductIds.length === 0 && (
            <small style={{ color: "var(--adm-navy)", fontWeight: 600, marginTop: "0.2rem" }}>
              Add at least 1 product below so this category also shows as a row on the{" "}
              {ROOMS.find((r) => r.key === (value as CategoryInput).room)?.label ?? "room"} page (empty categories appear in the dropdown, but stay hidden on the page).
            </small>
          )}
        </div>
      )}

      {sections.map((s) => (
        <details key={s.title} className="adm-fold" open={s.open}>
          <summary>
            <span>
              <strong>{s.title}</strong>
              <small>{s.hint}</small>
            </span>
          </summary>
          <div className="adm-fold-body">
            <SchemaForm schema={s.schema} value={value} onChange={setValue} />
          </div>
        </details>
      ))}

      {kind === "category" && categoryPickerSchema && (
        <details className="adm-fold" open>
          <summary>
            <span>
              <strong>2. Products ({categoryProductIds.length})</strong>
              <small>Click the box below to add or remove products in this category</small>
            </span>
          </summary>
          <div className="adm-fold-body">
            <SchemaForm
              schema={categoryPickerSchema}
              value={{ productIds: categoryProductIds }}
              onChange={(next) => {
                const n = next as { productIds?: string[] };
                setCategoryProductIds(Array.isArray(n.productIds) ? n.productIds : []);
              }}
            />
          </div>
        </details>
      )}

      {kind === "category" && !categoryPickerSchema && props.products && props.products.length > 0 && (
        <details className="adm-fold" open>
          <summary>
            <span>
              <strong>Products in this category ({props.products.length})</strong>
              <small>Click “Edit” on any product to update its photo, name, price, description or details</small>
            </span>
          </summary>
          <div className="adm-fold-body">
            <div className="adm-table-wrap">
              <table className="adm-table">
                <thead>
                  <tr>
                    <th aria-label="Photo" style={{ width: "48px" }} />
                    <th>Product</th>
                    <th>Price</th>
                    <th>Status</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {props.products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <img src={p.primaryImage} alt="" className="adm-thumb" />
                      </td>
                      <td>
                        <Link href={`/admin/products/${p.id}`}>
                          <strong>{p.name}</strong>
                        </Link>
                        <br />
                        <small className="adm-muted">{p.subtitle || p.id}</small>
                      </td>
                      <td>
                        {p.priceOnEnquiry ? (
                          <span className="adm-muted">On enquiry</span>
                        ) : (
                          new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(p.priceINR ?? Math.round(p.priceUSD * 83.5))
                        )}
                      </td>
                      <td>
                        <span className={`adm-badge ${p.inStock ? "adm-badge--ok" : "adm-badge--warn"}`}>
                          {p.inStock ? "In stock" : "Out of stock"}
                        </span>
                      </td>
                      <td>
                        <span className="adm-row">
                          <Link href={`/admin/products/${p.id}`} className="adm-btn adm-btn--small">
                            Edit
                          </Link>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </details>
      )}
    </div>
  );
}
