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
      keys: ["id", "name", "subtitle", "priceINR", "priceOnEnquiry", "primaryImage", "categories", "inStock"],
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
    { title: "Basic details", hint: "Name, photo and menu group", keys: ["slug", "label", "image", "room"], open: true },
    { title: "Page & menu settings", hint: "Introduction text and order", keys: ["description", "position"] },
  ],
  collection: [
    {
      title: "Basic details",
      hint: "Name, banner, introduction and how the page is laid out",
      keys: ["slug", "title", "heroImage", "intro", "layout"],
      open: true,
    },
    {
      title: "Products",
      hint: "Which products this collection shows, and in what order",
      keys: ["source", "productIds", "limit", "showCount"],
      open: true,
      layout: "products",
    },
    {
      title: "Rows",
      hint: "The collections shown on this page, one sliding row each",
      keys: ["childSlugs"],
      open: true,
      layout: "collections",
    },
    {
      title: "Rows",
      hint: "Every category in the chosen menu group becomes a row (add categories under Categories)",
      keys: ["room"],
      open: true,
      layout: "room",
    },
    {
      title: "Flag, menu & order",
      hint: "Flag / row icon (when it's a row on International or another page), top-menu name and caption, order",
      keys: ["icon", "menuLabel", "tagline", "position"],
      open: true,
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
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string } | null>(() =>
    originalKey && justSavedKey === originalKey
      ? { kind: "ok", text: "Saved. The website now shows this version." }
      : null,
  );
  const [pending, startTransition] = useTransition();
  const dirty = JSON.stringify(value) !== JSON.stringify(saved);

  useEffect(() => {
    setValue(initial);
    setSaved(initial);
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

  const current = value as Record<string, unknown>;
  const name = String((kind === "product" ? current.name : kind === "collection" ? current.title : current.label) || "");
  const title = isNew ? `New ${text.noun}` : name || originalKey;

  const save = () =>
    startTransition(async () => {
      const result: ActionResult<{ id?: string; slug?: string }> =
        kind === "product"
          ? await saveProductAction(originalKey, value)
          : kind === "collection"
            ? await saveCollectionAction(originalKey, value)
            : await saveCategoryAction(originalKey, value);
      if (!result.ok) {
        setMessage({ kind: "error", text: result.message });
        return;
      }
      if (isNew) {
        const key = result.data?.id ?? result.data?.slug ?? null;
        justSavedKey = key;
        router.replace(`${text.list}/${key}`);
        router.refresh();
        return;
      }
      setSaved(value);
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
          <button type="button" className="adm-btn adm-btn--ghost" disabled={!dirty || pending} onClick={() => setValue(saved)}>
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

      {kind === "category" && props.products && props.products.length > 0 && (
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
