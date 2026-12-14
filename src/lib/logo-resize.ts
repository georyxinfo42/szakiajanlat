// Browser only: shrinks an uploaded logo before it is sent, so it fits comfortably in a database
// row: max 400 px on the longer side and under 100 KB. PNG keeps transparency; a photo that is
// still too big as PNG becomes JPG on white. (Not WebP: the PDF library cannot embed WebP.)
import { MAX_LOGO_BYTES, MAX_LOGO_SIDE } from "./logo-limits";

export const ACCEPTED_LOGO_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

export type ResizeResult = { file: File } | { error: string };

function canvasBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Scales so the longer side is at most `max` px (never enlarges). */
export function fitSize(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

async function loadImage(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") return createImageBitmap(file);
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function resizeLogo(file: File): Promise<ResizeResult> {
  if (!(ACCEPTED_LOGO_TYPES as readonly string[]).includes(file.type))
    return { error: "Csak PNG, JPG vagy WebP kép tölthető fel (SVG nem)." };
  let img: ImageBitmap | HTMLImageElement;
  try {
    img = await loadImage(file);
  } catch {
    return {
      error:
        "Ezt a képet nem sikerült beolvasni. Próbálj egy másik PNG vagy JPG fájlt.",
    };
  }
  const base = file.name.replace(/\.[^.]*$/, "") || "logo";
  const draw = (max: number, background?: string) => {
    const { width, height } = fitSize(img.width, img.height, max);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    if (background) {
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, width, height);
    }
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, width, height);
    return canvas;
  };
  for (const max of [MAX_LOGO_SIDE, 320, 256]) {
    const png = await canvasBlob(draw(max), "image/png");
    if (png && png.size <= MAX_LOGO_BYTES)
      return { file: new File([png], `${base}.png`, { type: "image/png" }) };
  }
  for (const quality of [0.9, 0.8, 0.65]) {
    const jpg = await canvasBlob(
      draw(MAX_LOGO_SIDE, "#ffffff"),
      "image/jpeg",
      quality,
    );
    if (jpg && jpg.size <= MAX_LOGO_BYTES)
      return { file: new File([jpg], `${base}.jpg`, { type: "image/jpeg" }) };
  }
  return {
    error:
      "A képet nem sikerült 100 KB alá kicsinyíteni. Próbálj egy egyszerűbb képet.",
  };
}
