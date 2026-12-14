// Company logos: validated uploads kept in file storage (R2 in production), referenced by
// User.logoKey. Served publicly at /logo/<userId>/<file> (they appear on the customer's quote
// page anyway); a new upload gets a new random name, so URLs can be cached forever.
import { randomToken } from "./tokens";
import { isValidStorageKey, type FileStorage } from "./storage";

export const MAX_LOGO_BYTES = 500 * 1024;
// react-pdf cannot embed WEBP
const TYPES = { "image/png": "png", "image/jpeg": "jpg" } as const;
type LogoType = keyof typeof TYPES;

export type CheckedLogo = { bytes: Uint8Array; contentType: LogoType };

/** Checks type, size and the file signature. Returns a Hungarian error message or the bytes. */
export async function checkLogoUpload(file: File): Promise<{ error: string } | { logo: CheckedLogo }> {
  if (!(file.type in TYPES)) return { error: "Csak PNG vagy JPG kép tölthető fel." };
  if (file.size > MAX_LOGO_BYTES) return { error: "A logó legfeljebb 500 KB lehet." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPng = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b);
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (!(file.type === "image/png" ? isPng : isJpeg)) return { error: "A fájl nem érvényes PNG vagy JPG kép." };
  return { logo: { bytes, contentType: file.type as LogoType } };
}

export function newLogoKey(userId: string, contentType: LogoType): string {
  return `logos/${userId}/${randomToken(16)}.${TYPES[contentType]}`;
}

/** Stores the logo and returns its key. The caller saves the key, then calls removeLogo(old). */
export async function storeLogo(storage: FileStorage, userId: string, logo: CheckedLogo): Promise<string> {
  const key = newLogoKey(userId, logo.contentType);
  await storage.put(key, logo.bytes, logo.contentType);
  return key;
}

/** Best effort: a leftover file is harmless, a failed profile save is not. */
export async function removeLogo(storage: FileStorage, key: string | null | undefined): Promise<void> {
  if (!key || !isValidStorageKey(key)) return;
  try {
    await storage.delete(key);
  } catch (e) {
    console.error("logo delete failed", key, e);
  }
}

/** Public URL of a stored logo: logos/<userId>/<file> -> /logo/<userId>/<file> */
export function logoUrl(key: string | null | undefined): string | null {
  if (!key || !isValidStorageKey(key) || !key.startsWith("logos/")) return null;
  return `/${key.replace(/^logos\//, "logo/")}`;
}

/** Inverse of logoUrl for the /logo/[userId]/[file] route; null for anything that is not a logo key. */
export function logoKeyFromParams(userId: string, file: string): string | null {
  const key = `logos/${userId}/${file}`;
  return isValidStorageKey(key) ? key : null;
}

/** The logo as a data URL for the PDF renderer (null when missing or unreadable). */
export async function logoDataUrl(storage: FileStorage, key: string | null | undefined): Promise<string | null> {
  if (!key || !isValidStorageKey(key)) return null;
  try {
    const file = await storage.get(key);
    if (!file || !(file.contentType in TYPES)) return null;
    return `data:${file.contentType};base64,${Buffer.from(file.bytes).toString("base64")}`;
  } catch (e) {
    console.error("logo read failed", key, e);
    return null;
  }
}
