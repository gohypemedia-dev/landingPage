"use client";

/**
 * Stamps light, widely spaced diagonal "MALLIKARJUNA / FURNITURE WORLD" watermarks
 * directly into an image file using HTML canvas before uploading it to storage.
 * Leaves videos and non-image files untouched.
 */
export async function applyImageWatermark(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;

  const bitmap = await createImageBitmap(file).catch(() => null);
  if (!bitmap) return file;

  const { width, height } = bitmap;
  if (!width || !height) {
    bitmap.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    return file;
  }

  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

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

  const outType =
    file.type === "image/png" || file.type === "image/webp" || file.type === "image/jpeg"
      ? file.type
      : "image/jpeg";
  const quality = outType === "image/png" ? undefined : 0.92;

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, outType, quality),
  );
  if (!blob) return file;

  return new File([blob], file.name, { type: outType, lastModified: Date.now() });
}
