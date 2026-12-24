import "server-only";

import { cacheLife, cacheTag } from "next/cache";

import type { Prisma } from "@/generated/prisma/client";
import { builtInCollections, LEGACY_PAGE_CATEGORIES } from "@/data/collections";
import { DEFAULT_CATALOG } from "@/lib/catalog/defaults";
import {
  categorySchema,
  collectionSchema,
  toCollection,
  toCollectionInput,
  type Collection,
  type CollectionInput,
  productSchema,
  toCategory,
  toCategoryInput,
  toProduct,
  toProductInput,
  type Catalog,
  type CategoryInput,
  type ProductInput,
} from "@/lib/catalog/schema";
import { getPrisma } from "@/lib/server/db";
import { isDatabaseConfigured } from "@/lib/server/env";

export const CATALOG_TAG = "catalog";

/** A problem the admin can fix (shown to them as is). */
export class CatalogError extends Error {}

type Db = Prisma.TransactionClient | ReturnType<typeof getPrisma>;
type ProductRow = { id: string; data: unknown };
type CategoryRow = { slug: string; position: number; data: unknown };
type CollectionRow = { slug: string; position: number; data: unknown };
type Legacy = NonNullable<Parameters<typeof builtInCollections>[1]>;

/** What goes in the `data` column: everything except the fields stored in their own columns. */
const without = <T extends object>(value: T, keys: (keyof T)[]) =>
  Object.fromEntries(Object.entries(value).filter(([k]) => !keys.includes(k as keyof T))) as Prisma.InputJsonValue;
const productData = (input: ProductInput) => without(input, ["id"]);
const categoryData = (input: CategoryInput) => without(input, ["slug", "position"]);
const collectionData = (input: CollectionInput) => without(input, ["slug", "position"]);
const isDeleted = (data: unknown) => Boolean((data as { _deleted?: boolean } | null)?._deleted);

/** An old page-only category (Living, Italian…) that is now a collection. */
const isLegacyPageCategory = (row: CategoryRow) =>
  LEGACY_PAGE_CATEGORIES[row.slug] !== undefined && (row.data as { href?: string } | null)?.href === LEGACY_PAGE_CATEGORIES[row.slug];

/**
 * Saved collections, or until the first one is saved, the built-in ones (with the
 * photos and names that were set on the old page-only categories carried over).
 */
function buildCollections(rows: CollectionRow[] | null, products: Catalog["products"], legacy: Legacy): Collection[] {
  if (!rows || rows.length === 0) return builtInCollections(products, legacy).map(toCollection);
  const out: Collection[] = [];
  for (const row of rows) {
    if (isDeleted(row.data)) continue;
    const parsed = collectionSchema.safeParse({ ...(row.data as object), slug: row.slug, position: row.position });
    if (parsed.success) out.push(toCollection(parsed.data));
    else console.warn(`[catalog] collection "${row.slug}" is invalid and was skipped`, parsed.error.issues[0]);
  }
  return out;
}

/** Rows → storefront catalog. Rows that no longer match their schema are skipped (and logged). */
function rowsToCatalog(products: ProductRow[], categories: CategoryRow[], collections: CollectionRow[] | null, legacy: Legacy): Catalog {
  const out: Catalog = { products: [], categories: [], collections: [] };
  for (const row of categories) {
    if (isLegacyPageCategory(row)) continue;
    const parsed = categorySchema.safeParse({ ...(row.data as object), slug: row.slug, position: row.position });
    if (parsed.success) out.categories.push(toCategory(parsed.data));
    else console.warn(`[catalog] category "${row.slug}" is invalid and was skipped`, parsed.error.issues[0]);
  }
  const deletedIds = new Set<string>();
  for (const row of products) {
    if ((row.data as { _deleted?: boolean } | null)?._deleted) {
      deletedIds.add(row.id);
      continue;
    }
    const parsed = productSchema.safeParse({ ...(row.data as object), id: row.id });
    if (parsed.success) out.products.push(toProduct(parsed.data));
    else console.warn(`[catalog] product "${row.id}" is invalid and was skipped`, parsed.error.issues[0]);
  }

  // Ensure newly added built-in categories appear even on already-imported DBs.
  for (const slug of ["home-theatres"]) {
    if (!out.categories.some((c) => c.slug === slug)) {
      const builtIn = DEFAULT_CATALOG.categories.find((c) => c.slug === slug);
      if (builtIn) out.categories.push(builtIn);
    }
  }
  const existingIds = new Set(out.products.map((p) => p.id));
  for (const builtInProduct of DEFAULT_CATALOG.products) {
    const isAddedCategory =
      builtInProduct.categories?.includes("home-theatres") ||
      builtInProduct.categories?.includes("dining") ||
      builtInProduct.categories?.includes("outdoor") ||
      builtInProduct.categories?.includes("sofas") ||
      builtInProduct.categories?.includes("beds");
    if (isAddedCategory && !existingIds.has(builtInProduct.id) && !deletedIds.has(builtInProduct.id)) {
      out.products.push(builtInProduct);
    }
  }
  out.collections = buildCollections(collections, out.products, legacy);
  return out;
}

/** What the old page-only categories and the old "International page" editor held, to seed the built-in collections. */
function legacyValues(categories: CategoryRow[], internationalPage: unknown): Legacy {
  const sections = (internationalPage as { sections?: unknown } | null)?.sections;
  return {
    categories: Object.fromEntries(categories.filter(isLegacyPageCategory).map((r) => [r.slug, r.data as Legacy["categories"][string]])),
    internationalSections: Array.isArray(sections) ? sections : [],
  };
}

async function loadRows(db: Db, { inTransaction = false } = {}) {
  const collectionsQuery = db.collection.findMany({ orderBy: [{ position: "asc" }, { slug: "asc" }] });
  const [products, categories, collections, intl] = await Promise.all([
    db.product.findMany({ orderBy: [{ position: "asc" }, { createdAt: "asc" }] }),
    db.category.findMany({ orderBy: [{ position: "asc" }, { slug: "asc" }] }),
    // Outside a save, a missing collections table (migration not yet applied) shows the built-in collections.
    inTransaction
      ? collectionsQuery
      : collectionsQuery.catch((error: unknown) => {
          console.error("[catalog] collections could not be read; showing the built-in ones (run npm run db:deploy)", error);
          return null;
        }),
    db.siteContent.findUnique({ where: { key: "internationalPage" }, select: { value: true } }),
  ]);
  return {
    products,
    categories,
    collections,
    legacy: legacyValues(categories, intl?.value ?? null),
    imported: products.length > 0 || categories.length > 0,
  };
}

/** The catalog from loaded rows: the built-in products and categories until they are imported. */
function toCatalog(rows: Awaited<ReturnType<typeof loadRows>>): Catalog {
  if (rows.imported) return rowsToCatalog(rows.products, rows.categories, rows.collections, rows.legacy);
  return { ...DEFAULT_CATALOG, collections: buildCollections(rows.collections, DEFAULT_CATALOG.products, rows.legacy) };
}

/**
 * Products and categories for the public site. Cached until an admin saves
 * (updateTag), like the homepage content. Until the catalog has been copied
 * into the database, or while it is unreachable, the built-in catalog is shown.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);

  if (!isDatabaseConfigured()) {
    cacheLife("minutes");
    return DEFAULT_CATALOG;
  }

  try {
    const rows = await loadRows(getPrisma());
    // Built-in collections shown because their table couldn't be read: retry soon rather than keep them.
    if (rows.collections === null) cacheLife("minutes");
    else cacheLife("max");
    return toCatalog(rows);
  } catch (error) {
    console.error("[catalog] database read failed; serving the built-in catalog", error);
    cacheLife("minutes");
    return DEFAULT_CATALOG;
  }
}

/** Always reads live database state for the admin so changes never look stale. */
export async function getCatalogForAdmin() {
  const rows = await loadRows(getPrisma());
  const { products, categories, collections, imported } = rows;
  const updatedAt: Record<string, string> = Object.fromEntries([
    ...(imported ? products.map((p) => [`product:${p.id}`, p.updatedAt.toISOString()]) : []),
    ...(imported ? categories.map((c) => [`category:${c.slug}`, c.updatedAt.toISOString()]) : []),
    ...(collections ?? []).map((c) => [`collection:${c.slug}`, c.updatedAt.toISOString()]),
  ]);
  const productCreatedAt: Record<string, number> = Object.fromEntries(
    imported ? products.map((p) => [p.id, p.createdAt.getTime()]) : [],
  );
  return {
    catalog: toCatalog(rows),
    imported,
    productCreatedAt,
    /** False until the first collection is saved (the built-in collections are shown). */
    collectionsSaved: Boolean(collections?.length),
    /** False when the collections table doesn't exist yet (npm run db:deploy not run). */
    collectionsReady: collections !== null,
    updatedAt,
  };
}

/**
 * The first change made in the admin copies the built-in catalog into the
 * database, so editing one product never makes the others disappear.
 */
async function ensureImported(tx: Prisma.TransactionClient, userId: string) {
  const [products, categories] = await Promise.all([tx.product.count(), tx.category.count()]);
  if (products > 0 || categories > 0) return;
  await tx.category.createMany({
    data: DEFAULT_CATALOG.categories.map((c) => {
      const input = toCategoryInput(c);
      return { slug: input.slug, position: input.position, data: categoryData(input), updatedById: userId };
    }),
  });
  await tx.product.createMany({
    data: DEFAULT_CATALOG.products.map((p, i) => ({
      id: p.id,
      position: (i + 1) * 10,
      data: productData(toProductInput(p)),
      updatedById: userId,
    })),
  });
}

const transaction = <T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) =>
  getPrisma().$transaction(fn, { maxWait: 10_000, timeout: 20_000 });

/**
 * The first collection saved copies the built-in collections (as the site shows them
 * now) into the database, so editing one never makes the others disappear.
 */
async function ensureCollectionsImported(tx: Prisma.TransactionClient, userId: string) {
  await ensureImported(tx, userId);
  if ((await tx.collection.count()) > 0) return;
  const { collections } = toCatalog(await loadRows(tx, { inTransaction: true }));
  await tx.collection.createMany({
    data: collections.map((c) => {
      const input = toCollectionInput(c);
      return { slug: input.slug, position: input.position, data: collectionData(input), updatedById: userId };
    }),
  });
}

export async function importCatalog(userId: string) {
  await transaction((tx) => ensureCollectionsImported(tx, userId));
}

/** Creates a product (originalId null) or updates one. Returns the product's id. */
export async function saveProduct(
  originalId: string | null,
  input: ProductInput,
  userId: string,
  homepageSlugs?: string[],
) {
  return transaction(async (tx) => {
    await ensureImported(tx, userId);

    // Ensure built-in categories referenced by the product (such as home-theatres) exist in DB.
    const known = new Set((await tx.category.findMany({ select: { slug: true } })).map((c) => c.slug));
    for (const slug of input.categories) {
      if (!known.has(slug)) {
        const builtInCat = DEFAULT_CATALOG.categories.find((c) => c.slug === slug);
        if (builtInCat) {
          const catInput = toCategoryInput(builtInCat);
          await tx.category.create({
            data: { slug: catInput.slug, position: catInput.position, data: categoryData(catInput), updatedById: userId },
          });
          known.add(slug);
        }
      }
    }
    const value: ProductInput = { ...input, categories: input.categories.filter((s) => known.has(s)) };
    const savedId = originalId ?? value.id;

    if (originalId === null) {
      const existing = await tx.product.findUnique({ where: { id: value.id }, select: { id: true, data: true } });
      const wasDeleted = Boolean((existing?.data as { _deleted?: boolean } | null)?._deleted);
      if (existing && !wasDeleted) {
        throw new CatalogError(`A product with the web address “${value.id}” already exists. Choose another.`);
      }
      const first = await tx.product.aggregate({ _min: { position: true } });
      const nextPos = (first._min.position ?? 0) - 10;
      if (existing && wasDeleted) {
        await tx.product.update({
          where: { id: value.id },
          data: { position: nextPos, data: productData(value), updatedById: userId },
        });
      } else {
        await tx.product.create({
          data: { id: value.id, position: nextPos, data: productData(value), updatedById: userId },
        });
      }
    } else {
      const updated = await tx.product.updateMany({
        where: { id: originalId },
        data: { data: productData({ ...value, id: originalId }), updatedById: userId },
      });
      if (updated.count === 0) {
        const builtInProduct = DEFAULT_CATALOG.products.find((p) => p.id === originalId);
        if (!builtInProduct) throw new CatalogError("This product no longer exists. It may have been deleted.");
        const last = await tx.product.aggregate({ _max: { position: true } });
        await tx.product.create({
          data: {
            id: originalId,
            position: (last._max.position ?? 0) + 10,
            data: productData({ ...value, id: originalId }),
            updatedById: userId,
          },
        });
      }
    }

    // Sync homepage section tags (New Designs, Best Sellers, Online Exclusive) in one save.
    if (homepageSlugs !== undefined) {
      await ensureCollectionsImported(tx, userId);
      const wanted = new Set(homepageSlugs);
      const rows = await tx.collection.findMany({
        where: { slug: { in: ["new-designs", "best-sellers", "online-exclusive"] } },
        select: { slug: true, data: true },
      });
      for (const row of rows) {
        if (isDeleted(row.data)) continue;
        const data = row.data as Partial<CollectionInput>;
        const current = Array.isArray(data.productIds) ? data.productIds : [];
        const hasId = current.includes(savedId);
        const shouldHave = wanted.has(row.slug);
        if (hasId === shouldHave) continue;
        const next = shouldHave ? [...current, savedId] : current.filter((x) => x !== savedId);
        await tx.collection.update({
          where: { slug: row.slug },
          data: { data: { ...data, productIds: next } as Prisma.InputJsonValue, updatedById: userId },
        });
      }
    }

    return savedId;
  });
}

export async function deleteProduct(id: string, userId: string) {
  await transaction(async (tx) => {
    await ensureImported(tx, userId);
    const isBuiltIn = DEFAULT_CATALOG.products.some((p) => p.id === id);
    if (isBuiltIn) {
      await tx.product.upsert({
        where: { id },
        create: { id, position: 0, data: { _deleted: true }, updatedById: userId },
        update: { data: { _deleted: true }, updatedById: userId },
      });
    } else {
      await tx.product.deleteMany({ where: { id } });
    }
  });
}

/** Creates a category (originalSlug null) or updates one. Returns its slug. */
export async function saveCategory(
  originalSlug: string | null,
  input: CategoryInput,
  userId: string,
  productIds?: string[],
) {
  return transaction(async (tx) => {
    await ensureImported(tx, userId);
    const slug = originalSlug ?? input.slug;

    if (originalSlug === null) {
      if (await tx.category.findUnique({ where: { slug: input.slug }, select: { slug: true } })) {
        throw new CatalogError(`A category with the web address “${input.slug}” already exists. Choose another.`);
      }
      await tx.category.create({
        data: { slug: input.slug, position: input.position, data: categoryData(input), updatedById: userId },
      });
    } else {
      const updated = await tx.category.updateMany({
        where: { slug: originalSlug },
        data: { position: input.position, data: categoryData(input), updatedById: userId },
      });
      if (updated.count === 0) {
        const builtInCat = DEFAULT_CATALOG.categories.find((c) => c.slug === originalSlug);
        if (!builtInCat) throw new CatalogError("This category no longer exists. It may have been deleted.");
        await tx.category.create({
          data: { slug: originalSlug, position: input.position, data: categoryData(input), updatedById: userId },
        });
      }
    }

    // Sync which products belong to this category right from the Category form.
    if (productIds !== undefined) {
      const wanted = new Set(productIds);
      const dbProducts = await tx.product.findMany({ select: { id: true, data: true } });
      const dbIds = new Set(dbProducts.map((p) => p.id));

      for (const row of dbProducts) {
        if (isDeleted(row.data)) continue;
        const data = row.data as { categories?: unknown };
        const current = Array.isArray(data.categories) ? (data.categories as string[]) : [];
        const hasSlug = current.includes(slug);
        const shouldHave = wanted.has(row.id);
        if (hasSlug === shouldHave) continue;
        const next = shouldHave ? [...current, slug] : current.filter((s) => s !== slug);
        await tx.product.update({
          where: { id: row.id },
          data: { data: { ...data, categories: next } as Prisma.InputJsonValue, updatedById: userId },
        });
      }

      // Also handle built-in products that aren't in the DB table yet.
      for (const builtIn of DEFAULT_CATALOG.products) {
        if (dbIds.has(builtIn.id)) continue;
        const current = builtIn.categories ?? [];
        const hasSlug = current.includes(slug);
        const shouldHave = wanted.has(builtIn.id);
        if (hasSlug === shouldHave) continue;
        const next = shouldHave ? [...current, slug] : current.filter((s) => s !== slug);
        const inputProd = { ...toProductInput(builtIn), categories: next };
        await tx.product.create({
          data: { id: builtIn.id, position: 0, data: productData(inputProd), updatedById: userId },
        });
      }
    }

    return slug;
  });
}

/** Deletes a category and removes it from every product that listed it. */
export async function deleteCategory(slug: string, userId: string) {
  await transaction(async (tx) => {
    await ensureImported(tx, userId);
    await tx.category.deleteMany({ where: { slug } });

    const products = await tx.product.findMany({ select: { id: true, data: true } });
    for (const p of products) {
      const data = p.data as { categories?: unknown };
      if (Array.isArray(data.categories) && data.categories.includes(slug)) {
        await tx.product.update({
          where: { id: p.id },
          data: { data: { ...data, categories: data.categories.filter((s) => s !== slug) } as Prisma.InputJsonValue },
        });
      }
    }
  });
}

/** Creates a collection (originalSlug null) or updates one. Returns its slug. */
export async function saveCollection(
  originalSlug: string | null,
  input: CollectionInput,
  userId: string,
  parentSlugs?: string[],
) {
  return transaction(async (tx) => {
    await ensureCollectionsImported(tx, userId);
    const slug = originalSlug ?? input.slug;

    // Keep only products and collections that exist (and never the collection itself).
    const [productRows, collectionRows] = await Promise.all([
      tx.product.findMany({ select: { id: true, data: true } }),
      tx.collection.findMany({ select: { slug: true, position: true, data: true } }),
    ]);
    const productIds = new Set([
      ...productRows.filter((p) => !isDeleted(p.data)).map((p) => p.id),
      ...DEFAULT_CATALOG.products.filter((p) => !productRows.some((r) => r.id === p.id)).map((p) => p.id),
    ]);
    const collectionSlugs = new Set(collectionRows.filter((c) => !isDeleted(c.data)).map((c) => c.slug));
    const value: CollectionInput = {
      ...input,
      slug,
      productIds: [...new Set(input.productIds)].filter((id) => productIds.has(id)),
      childSlugs: [...new Set(input.childSlugs)].filter((s) => s !== slug && collectionSlugs.has(s)),
    };

    const existing = collectionRows.find((c) => c.slug === slug);
    if (originalSlug === null) {
      if (existing && !isDeleted(existing.data)) {
        throw new CatalogError(`A collection with the web address “${slug}” already exists. Choose another.`);
      }
      await tx.collection.upsert({
        where: { slug },
        create: { slug, position: value.position, data: collectionData(value), updatedById: userId },
        update: { position: value.position, data: collectionData(value), updatedById: userId },
      });
    } else {
      if (!existing || isDeleted(existing.data)) throw new CatalogError("This collection no longer exists. It may have been deleted.");
      await tx.collection.update({
        where: { slug },
        data: { position: value.position, data: collectionData(value), updatedById: userId },
      });
    }

    // Keep parent "rows of other collections" pages (e.g. International) in sync in one save.
    if (parentSlugs !== undefined) {
      const wanted = new Set(parentSlugs.filter((s) => s !== slug));
      for (const row of collectionRows) {
        if (row.slug === slug || isDeleted(row.data)) continue;
        const data = row.data as Partial<CollectionInput> | null;
        if (data?.layout !== "collections") continue;
        const currentChildren = Array.isArray(data.childSlugs) ? data.childSlugs : [];
        const hasSlug = currentChildren.includes(slug);
        const shouldHave = wanted.has(row.slug);
        if (hasSlug === shouldHave) continue;
        const nextChildren = shouldHave
          ? [...currentChildren, slug]
          : currentChildren.filter((s) => s !== slug);
        await tx.collection.update({
          where: { slug: row.slug },
          data: {
            data: { ...data, childSlugs: nextChildren } as Prisma.InputJsonValue,
            updatedById: userId,
          },
        });
      }
    }

    return slug;
  });
}

/** Adds or removes a single product from a collection's manual product list. */
export async function toggleCollectionProduct(
  slug: string,
  productId: string,
  enabled: boolean,
  userId: string,
) {
  return transaction(async (tx) => {
    await ensureCollectionsImported(tx, userId);
    const row = await tx.collection.findUnique({ where: { slug }, select: { slug: true, data: true } });
    if (!row || isDeleted(row.data)) throw new CatalogError(`Collection “${slug}” was not found.`);
    const data = row.data as Partial<CollectionInput>;
    const current = Array.isArray(data.productIds) ? data.productIds : [];
    const next = enabled
      ? current.includes(productId)
        ? current
        : [...current, productId]
      : current.filter((id) => id !== productId);
    await tx.collection.update({
      where: { slug },
      data: {
        data: { ...data, productIds: next } as Prisma.InputJsonValue,
        updatedById: userId,
      },
    });
    return next;
  });
}

/** Switches a collection to manual selection with the given products in order. */
export async function setCollectionManualMode(slug: string, productIds: string[], userId: string) {
  return transaction(async (tx) => {
    await ensureCollectionsImported(tx, userId);
    const row = await tx.collection.findUnique({ where: { slug }, select: { slug: true, data: true } });
    if (!row || isDeleted(row.data)) throw new CatalogError(`Collection “${slug}” was not found.`);
    const data = row.data as Partial<CollectionInput>;
    await tx.collection.update({
      where: { slug },
      data: {
        data: {
          ...data,
          source: "manual",
          limit: 0,
          productIds: [...new Set(productIds)],
        } as Prisma.InputJsonValue,
        updatedById: userId,
      },
    });
  });
}

/** Deletes a collection and removes it from the collections that showed it as a row. */
export async function deleteCollection(slug: string, userId: string) {
  await transaction(async (tx) => {
    await ensureCollectionsImported(tx, userId);
    // Deleting the very last collection leaves a marker row instead: an empty table would bring back the built-in ones.
    const others = (await tx.collection.findMany({ where: { slug: { not: slug } }, select: { data: true } })).filter(
      (c) => !isDeleted(c.data),
    );
    if (others.length > 0) await tx.collection.deleteMany({ where: { slug } });
    else await tx.collection.updateMany({ where: { slug }, data: { data: { _deleted: true }, updatedById: userId } });

    const rows = await tx.collection.findMany({ select: { slug: true, data: true } });
    for (const row of rows) {
      const data = row.data as { childSlugs?: unknown };
      if (Array.isArray(data.childSlugs) && data.childSlugs.includes(slug)) {
        await tx.collection.update({
          where: { slug: row.slug },
          data: { data: { ...data, childSlugs: data.childSlugs.filter((s) => s !== slug) } as Prisma.InputJsonValue },
        });
      }
    }
  });
}
