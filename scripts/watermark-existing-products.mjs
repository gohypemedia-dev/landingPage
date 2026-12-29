import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import sharp from "sharp";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

const DRY_RUN = process.argv.includes("--dry-run");
const ROOT = process.cwd();
const BACKUP_DIR = path.join(ROOT, "backups", "original-product-images");
const R2_BACKUP_DIR = path.join(BACKUP_DIR, "r2");
const LOCAL_BACKUP_DIR = path.join(BACKUP_DIR, "local");
const MANIFEST_PATH = path.join(BACKUP_DIR, "manifest.json");

const R2_BASE = (process.env.R2_PUBLIC_URL || "").replace(/\/+$/, "");

function makeR2() {
  return new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID,
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

function buildWatermarkSvg(width, height) {
  const shortSide = Math.min(width, height);
  const tileW = Math.round(Math.max(280, shortSide * 0.52));
  const tileH = Math.round(tileW * 0.7);
  const mainFont = Math.max(10, Math.round(tileW * 0.028 * 10) / 10);
  const subFont = Math.max(6.5, Math.round(tileW * 0.018 * 10) / 10);
  const mainStroke = Math.max(0.6, Math.round(mainFont * 0.08 * 100) / 100);
  const subStroke = Math.max(0.5, Math.round(subFont * 0.09 * 100) / 100);
  const mainLs = Math.round(mainFont * 0.16 * 10) / 10;
  const subLs = Math.round(subFont * 0.18 * 10) / 10;

  const marks = [];
  for (let y = -tileH; y < height + tileH; y += tileH) {
    for (let x = -tileW; x < width + tileW; x += tileW) {
      const pts = [
        [Math.round(x + tileW * 0.25), Math.round(y + tileH * 0.25)],
        [Math.round(x + tileW * 0.75), Math.round(y + tileH * 0.75)],
      ];
      for (const [cx, cy] of pts) {
        marks.push(
          `<g transform="rotate(-22 ${cx} ${cy})" font-family="Arial,Helvetica,sans-serif" font-weight="600" text-anchor="middle" fill="rgba(255,255,255,0.28)" stroke="rgba(0,0,0,0.13)" paint-order="stroke fill">` +
            `<text x="${cx}" y="${Math.round(cy - subFont * 0.25)}" font-size="${mainFont}" letter-spacing="${mainLs}" stroke-width="${mainStroke}">MALLIKARJUNA</text>` +
            `<text x="${cx}" y="${Math.round(cy + mainFont * 0.75)}" font-size="${subFont}" letter-spacing="${subLs}" stroke-width="${subStroke}">FURNITURE WORLD</text>` +
            `</g>`,
        );
      }
    }
  }

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${marks.join("")}</svg>`,
  );
}

async function watermarkBuffer(inputBuf, ext) {
  const base = sharp(inputBuf).rotate();
  const meta = await base.metadata();
  const width = meta.width;
  const height = meta.height;
  if (!width || !height) throw new Error("Could not read image dimensions");

  const overlay = buildWatermarkSvg(width, height);
  let pipeline = base.composite([{ input: overlay, left: 0, top: 0 }]);

  const lower = ext.toLowerCase();
  if (lower === ".png") pipeline = pipeline.png({ compressionLevel: 9 });
  else if (lower === ".webp") pipeline = pipeline.webp({ quality: 90 });
  else if (lower === ".avif") pipeline = pipeline.avif({ quality: 75 });
  else pipeline = pipeline.jpeg({ quality: 90, mozjpeg: true });

  return pipeline.toBuffer();
}

function contentTypeFor(ext) {
  const lower = ext.toLowerCase();
  if (lower === ".png") return "image/png";
  if (lower === ".webp") return "image/webp";
  if (lower === ".avif") return "image/avif";
  return "image/jpeg";
}

async function streamToBuffer(stream) {
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const SKIP_KEYS = new Set([
  // CEO & Managing Director portraits — never watermark people's faces
  "images/2026/e5ff12e0-7910-4418-ac19-9463281929fa.jpg",
  "images/2026/d6215cd1-0740-4770-8af6-89ea2c7c83eb.jpg",
  "images/2026/3506716e-cfbd-4d9b-a12c-fca37140d0b3.jpg",
]);

const SKIP_LOCAL = new Set([
  "/images/mallikarjuna-new-logo.png",
  "/images/nav-earth-globe.png",
]);

const SECTION_KEYS_TO_WATERMARK = [
  "shopByLook",
  "popularCategories",
  "atmosphere",
  "addOnSale",
  "projects",
  "promoSlides",
  "festiveOffer",
  "inquiryPopup",
  "internationalPage",
  "newArrivalsPage",
];

async function main() {
  const INCLUDE_SECTIONS = process.argv.includes("--include-sections");
  const c = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await c.connect();
  const prods = await c.query('SELECT id, data FROM "products"');
  const sections = INCLUDE_SECTIONS
    ? await c.query('SELECT key, value FROM "site_content" WHERE key = ANY($1)', [SECTION_KEYS_TO_WATERMARK])
    : { rows: [] };
  await c.end();

  const r2Urls = new Set();
  const localPaths = new Set();

  const collectFrom = (obj) => {
    const str = JSON.stringify(obj);
    for (const u of str.match(/https?:\/\/[^"\\]+\.(?:jpe?g|png|webp|avif)/gi) || []) {
      if (R2_BASE && u.startsWith(R2_BASE + "/")) {
        const key = u.slice(R2_BASE.length + 1);
        if (!SKIP_KEYS.has(key)) r2Urls.add(u);
      }
    }
    for (const l of str.match(/"(\/images\/[^"\\]+)"/gi) || []) {
      const cleaned = l.replace(/"/g, "");
      if (/\.(?:jpe?g|png|webp|avif)$/i.test(cleaned) && !SKIP_LOCAL.has(cleaned)) {
        localPaths.add(cleaned);
      }
    }
  };

  for (const row of prods.rows) collectFrom(row.data);
  for (const row of sections.rows) collectFrom(row.value);

  console.log(
    `Found ${r2Urls.size} R2 images and ${localPaths.size} local images` +
      (INCLUDE_SECTIONS ? " (products + homepage sections)." : " (products only)."),
  );
  if (DRY_RUN) return;

  fs.mkdirSync(R2_BACKUP_DIR, { recursive: true });
  fs.mkdirSync(LOCAL_BACKUP_DIR, { recursive: true });

  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"))
    : { updatedAt: null, r2: {}, local: {} };

  const s3 = makeR2();
  const bucket = process.env.R2_BUCKET_NAME;

  let r2Done = 0;
  for (const url of r2Urls) {
    const key = url.slice(R2_BASE.length + 1);
    const backupFile = path.join(R2_BACKUP_DIR, ...key.split("/"));
    fs.mkdirSync(path.dirname(backupFile), { recursive: true });

    let originalBuf;
    if (fs.existsSync(backupFile)) {
      // Always re-apply watermark from the clean original backup so re-runs never double-stamp!
      originalBuf = fs.readFileSync(backupFile);
    } else {
      const obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      originalBuf = await streamToBuffer(obj.Body);
      fs.writeFileSync(backupFile, originalBuf);
    }

    const ext = path.extname(key);
    const outBuf = await watermarkBuffer(originalBuf, ext);

    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: outBuf,
        ContentType: contentTypeFor(ext),
        CacheControl: "public, max-age=3600, must-revalidate",
      }),
    );

    manifest.r2[key] = { backup: path.relative(ROOT, backupFile), bytes: outBuf.length };
    r2Done++;
    console.log(`[R2 ${r2Done}/${r2Urls.size}] Watermarked ${key} (${Math.round(outBuf.length / 1024)} KB)`);
  }

  let localDone = 0;
  for (const rel of localPaths) {
    const cleanRel = rel.replace(/^\/+/, "");
    const absFile = path.join(ROOT, "public", ...cleanRel.split("/"));
    if (!fs.existsSync(absFile)) {
      console.warn(`[LOCAL SKIP] Missing ${absFile}`);
      continue;
    }

    const backupFile = path.join(LOCAL_BACKUP_DIR, ...cleanRel.split("/"));
    fs.mkdirSync(path.dirname(backupFile), { recursive: true });

    let originalBuf;
    if (fs.existsSync(backupFile)) {
      originalBuf = fs.readFileSync(backupFile);
    } else {
      originalBuf = fs.readFileSync(absFile);
      fs.writeFileSync(backupFile, originalBuf);
    }

    const ext = path.extname(absFile);
    const outBuf = await watermarkBuffer(originalBuf, ext);
    fs.writeFileSync(absFile, outBuf);

    manifest.local[rel] = { backup: path.relative(ROOT, backupFile), bytes: outBuf.length };
    localDone++;
    console.log(`[LOCAL ${localDone}/${localPaths.size}] Watermarked ${rel} (${Math.round(outBuf.length / 1024)} KB)`);
  }

  manifest.updatedAt = new Date().toISOString();
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2));
  console.log(`\nDone! Backups saved to ${BACKUP_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
