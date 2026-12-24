import { describe, expect, it } from "vitest";
import { filterQuery, parseFilter } from "@/lib/complaint-filter";
import { sniffImage } from "@/lib/image";
import { safePath } from "@/lib/safe-path";
import { likePattern } from "@/lib/store/supabase";

describe("safePath", () => {
  it("keeps paths on this site", () => expect(safePath("/report?a=1", "/")).toBe("/report?a=1"));
  it.each(["//evil.test", "/\\evil.test", "https://evil.test", "javascript:alert(1)", "/\t/evil.test", null, 5])(
    "refuses %s", (value) => expect(safePath(value, "/home")).toBe("/home"));
});

describe("sniffImage", () => {
  const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));
  it("recognises real photo formats from their bytes", () => {
    expect(sniffImage(bytes("\xff\xd8\xff\xe0"))).toBe("image/jpeg");
    expect(sniffImage(bytes("\x89PNG\r\n\x1a\n"))).toBe("image/png");
    expect(sniffImage(bytes("RIFF1234WEBP"))).toBe("image/webp");
  });
  it.each(["<svg onload=alert(1)>", "<html>", "GIF89a", ""])("refuses %s", (s) => expect(sniffImage(bytes(s))).toBeNull());
});

describe("likePattern", () => {
  it("treats wildcards and quotes as ordinary characters", () => {
    expect(likePattern("50%")).toBe('"%50\\\\%%"');
    expect(likePattern('a"),status.eq.x')).toBe('"%a\\"),status.eq.x%"');
  });
});

describe("parseFilter", () => {
  it("ignores values that are not on the lists", () => {
    expect(parseFilter({ status: "constructor", priority: "x", area: "mars", sort: "toString", page: "-3", category: "a b" }))
      .toEqual({ q: undefined, status: undefined, category: undefined, priority: undefined, area: undefined, sort: "newest", page: 1 });
  });
  it("round-trips through a link and starts again at page 1", () => {
    const filter = parseFilter({ q: " pipe ", status: "overdue", sort: "due", page: "3" });
    expect(filterQuery(filter)).toEqual({ q: "pipe", status: "overdue", sort: "due" });
    expect(filterQuery(filter, { page: 2 }).page).toBe("2");
  });
});
