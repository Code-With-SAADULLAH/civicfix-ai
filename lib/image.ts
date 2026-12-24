import { UserError } from "./domain";
import type { ImageType } from "./store/types";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

/** Decides the type from the file's own bytes; the name and declared type can be faked. */
export function sniffImage(bytes: Uint8Array): ImageType | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && ascii(1, 8) === "PNG\r\n\x1a\n") return "image/png";
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  return null;
}

export async function readImage(value: FormDataEntryValue | null) {
  if (!(value instanceof File) || value.size === 0) return null;
  if (value.size > MAX_IMAGE_BYTES) throw new UserError("The photo is larger than 4 MB. Choose a smaller one.");
  const bytes = Buffer.from(await value.arrayBuffer());
  const type = sniffImage(bytes);
  if (!type) throw new UserError("That file is not a JPEG, PNG or WebP photo.");
  return { bytes, type };
}
