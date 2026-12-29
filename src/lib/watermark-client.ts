"use client";

import { MAX_IMAGE_BYTES } from "@/lib/media";

async function decodeImage(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
} | null> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (bitmap && bitmap.width && bitmap.height) {
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    }
  }

  const url = URL.createObjectURL(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(url),
      });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
}

/**
 * Stamps light, widely spaced diagonal "MALLIKARJUNA / FURNITURE WORLD" watermarks
 * directly into an image file using HTML canvas before uploading it to storage.
 * Leaves videos and non-image files untouched.
 */
export async function applyImageWatermark(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;

  const decoded = await decodeImage(file);
  if (!decoded) return file;

  const { source, width, height, cleanup } = decoded;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    cleanup();
    return file;
  }

  ctx.drawImage(source, 0, 0, width, height);
  cleanup();

  const shortSide = Math.min(width, height);
  const tileW = Math.round(Math.max(280, shortSide * 0.52));
  const tileH = Math.round(tileW * 0.7);
  const mainFont = Math.max(10, Math.round(tileW * 0.028 * 10) / 10);
  const subFont = Math.max(6.5, Math.round(tileW * 0.018 * 10) / 10);
  const angle = (-22 * Math.PI) / 180;

  const drawMark = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";

    ctx.font = `600 ${mainFont}px Arial, Helvetica, sans-serif`;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.13)";
    ctx.lineWidth = Math.max(0.8, mainFont * 0.08);
    ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
    ctx.strokeText("MALLIKARJUNA", 0, -subFont * 0.55);
    ctx.fillText("MALLIKARJUNA", 0, -subFont * 0.55);

    ctx.font = `600 ${subFont}px Arial, Helvetica, sans-serif`;
    ctx.lineWidth = Math.max(0.6, subFont * 0.09);
    ctx.strokeText("FURNITURE WORLD", 0, mainFont * 0.65);
    ctx.fillText("FURNITURE WORLD", 0, mainFont * 0.65);

    ctx.restore();
  };

  for (let y = -tileH; y < height + tileH; y += tileH) {
    for (let x = -tileW; x < width + tileW; x += tileW) {
      drawMark(x + tileW * 0.25, y + tileH * 0.25);
      drawMark(x + tileW * 0.75, y + tileH * 0.75);
    }
  }

  let outType =
    file.type === "image/png" || file.type === "image/webp" || file.type === "image/jpeg"
      ? file.type
      : "image/jpeg";
  let blob = await canvasToBlob(canvas, outType, outType === "image/png" ? undefined : 0.92);

  // If PNG re-encoding pushed the file past the 10 MB upload cap, switch to JPEG
  if (blob && blob.size > MAX_IMAGE_BYTES) {
    outType = "image/jpeg";
    blob = await canvasToBlob(canvas, outType, 0.88);
  }
  if (!blob) return file;

  return new File([blob], file.name, { type: outType, lastModified: Date.now() });
}
