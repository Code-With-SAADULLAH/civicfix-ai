import type { Language } from "../domain";

const ROMAN_URDU =
  /\b(hai|hain|nahi|nahin|mein|raha|rahi|rahe|gaya|gayi|kar|karein|karen|ka|ki|ke|ko|se|aur|bohat|bahut|hamari|hamare|yahan|wahan|koi|sarak|gali|pani|paani|kachra|bijli|mehrbani|meherbani|dino|din|kharab|band|par|tak|wala|wali)\b/gi;

export function detectLanguage(text: string): Language {
  const arabic = text.match(/[\u0600-\u06FF]/g)?.length ?? 0;
  const latin = text.match(/[a-z]/gi)?.length ?? 0;
  if (arabic > latin * 0.5 && arabic > 0) return "ur";
  const words = text.split(/\s+/).length;
  const hits = text.match(ROMAN_URDU)?.length ?? 0;
  return hits >= 2 && hits / words >= 0.2 ? "roman_ur" : "en";
}

/** True when text should be laid out right to left in an Urdu typeface. */
export const isUrduScript = (text: string) => detectLanguage(text) === "ur";
