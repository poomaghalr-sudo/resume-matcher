// Reads text from a picture (photo or screenshot).
// Runs in the browser, so the picture never leaves the person's device.

export const MAX_IMAGE_BYTES = 12 * 1024 * 1024; // 12 MB
export const MAX_IMAGE_SIDE = 2200; // big phone photos are shrunk to this, it keeps reading fast
export const MAX_OCR_CHARS = 30_000; // same limit as the text boxes

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export function isImageFile(file: { name: string; type: string }): boolean {
  if (IMAGE_TYPES.includes(file.type)) return true;
  return /\.(png|jpe?g|webp)$/i.test(file.name);
}

// Never makes a picture bigger, only smaller.
export function fitSize(width: number, height: number, maxSide = MAX_IMAGE_SIDE): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const scale = maxSide / longest;
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export function cleanOcrText(raw: string): { text: string; truncated: boolean } {
  const t = raw
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u200B-\u200D\u2060\uFEFF]/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[\t ]+/g, " ")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (t.length > MAX_OCR_CHARS) return { text: t.slice(0, MAX_OCR_CHARS), truncated: true };
  return { text: t, truncated: false };
}

// Shrinks a big picture before reading it (browser only).
async function shrinkImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  try {
    const { width, height } = fitSize(bitmap.width, bitmap.height);
    if (width === bitmap.width && height === bitmap.height) return file;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    return blob ?? file;
  } finally {
    bitmap.close();
  }
}

// Reads English text from a picture. onProgress gets 0 to 100.
export async function ocrImage(file: File, onProgress?: (percent: number) => void): Promise<string> {
  const image = await shrinkImage(file);
  const { createWorker } = await import("tesseract.js"); // loaded only when a picture is chosen
  const worker = await createWorker("eng", 1, {
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text" && typeof m.progress === "number") {
        onProgress?.(Math.min(100, Math.round(m.progress * 100)));
      }
    },
  });
  try {
    const result = await worker.recognize(image);
    return result.data.text;
  } finally {
    await worker.terminate();
  }
}