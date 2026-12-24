/** Only paths inside this site, so a crafted link cannot send someone elsewhere after sign-in. */
export function safePath(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.startsWith("/")) return fallback;
  try {
    const url = new URL(value, "http://internal.invalid");
    return url.host === "internal.invalid" ? url.pathname + url.search : fallback;
  } catch {
    return fallback;
  }
}
